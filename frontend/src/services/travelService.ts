/**
 * 旅行计划服务
 * 提供旅行计划的 CRUD 操作和统计查询
 */

import { supabase } from './supabase';
import type { Tables, Inserts, Updates } from './supabase';

// 类型定义
export type TravelPlan = Tables<'travel_plans'>;
export type CreatePlanInput = Inserts<'travel_plans'>;
export type UpdatePlanInput = Updates<'travel_plans'>;

export type Expense = Tables<'expenses'>;
export type CreateExpenseInput = Inserts<'expenses'>;

// 旅行计划统计类型
export interface TravelStats {
  totalPlans: number;
  planningCount: number;
  confirmedCount: number;
  ongoingCount: number;
  completedCount: number;
  cancelledCount: number;
  totalBudget: number;
  avgBudget: number;
}

// 费用统计类型
export interface ExpenseStats {
  totalExpenses: number;
  expenseCount: number;
  transportation: number;
  accommodation: number;
  dining: number;
  tickets: number;
  shopping: number;
  other: number;
}

/**
 * 旅行计划服务
 */
export const travelService = {
  /**
   * 获取用户的所有旅行计划
   * @param options 查询选项
   * @returns 旅行计划列表
   */
  async getPlans(options?: {
    status?: string;
    limit?: number;
    offset?: number;
  }) {
    let query = supabase
      .from('travel_plans')
      .select('*')
      .order('created_at', { ascending: false });

    if (options?.status) {
      query = query.eq('status', options.status);
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    if (options?.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
    }

    const { data, error } = await query;

    if (error) {
      console.error('获取旅行计划失败:', error);
      throw error;
    }

    return data || [];
  },

  /**
   * 获取单个旅行计划详情
   * @param id 计划ID
   * @returns 旅行计划详情
   */
  async getPlanById(id: string) {
    const { data, error } = await supabase
      .from('travel_plans')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('获取旅行计划详情失败:', error);
      throw error;
    }

    return data;
  },

  /**
   * 创建旅行计划
   * @param plan 计划数据
   * @returns 创建的计划
   */
  async createPlan(plan: CreatePlanInput) {
    const { data, error } = await supabase
      .from('travel_plans')
      .insert(plan as any)
      .select()
      .single();

    if (error) {
      console.error('创建旅行计划失败:', error);
      throw error;
    }

    return data as TravelPlan;
  },

  /**
   * 更新旅行计划
   * @param id 计划ID
   * @param updates 更新内容
   * @returns 更新后的计划
   */
  async updatePlan(id: string, updates: UpdatePlanInput) {
    const { data, error } = await supabase
      .from('travel_plans')
      // @ts-expect-error - Supabase类型推导问题
      .update(updates as any)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('更新旅行计划失败:', error);
      throw error;
    }

    return data as TravelPlan;
  },

  /**
   * 删除旅行计划
   * @param id 计划ID
   */
  async deletePlan(id: string) {
    const { error } = await supabase
      .from('travel_plans')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('删除旅行计划失败:', error);
      throw error;
    }
  },

  /**
   * 获取用户的旅行统计
   * @returns 统计数据
   */
  async getUserStats(): Promise<TravelStats> {
    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('用户未登录');
    }

    // 获取所有旅行计划
    const { data: plans, error } = await supabase
      .from('travel_plans')
      .select('status, total_budget')
      .eq('user_id', user.id);

    if (error) {
      console.error('获取旅行统计失败:', error);
      throw error;
    }

    const plansData = plans as { status: string | null; total_budget: number | null }[];

    // 计算统计数据
    const stats: TravelStats = {
      totalPlans: plansData?.length || 0,
      planningCount: plansData?.filter(p => p.status === 'planning').length || 0,
      confirmedCount: plansData?.filter(p => p.status === 'confirmed').length || 0,
      ongoingCount: plansData?.filter(p => p.status === 'ongoing').length || 0,
      completedCount: plansData?.filter(p => p.status === 'completed').length || 0,
      cancelledCount: plansData?.filter(p => p.status === 'cancelled').length || 0,
      totalBudget: plansData?.reduce((sum, p) => sum + (Number(p.total_budget) || 0), 0) || 0,
      avgBudget: plansData?.length ? (plansData.reduce((sum, p) => sum + (Number(p.total_budget) || 0), 0) / plansData.length) : 0,
    };

    return stats;
  },

  /**
   * 订阅旅行计划变化（实时同步）
   * @param planId 计划ID
   * @param callback 回调函数
   * @returns 取消订阅的函数
   */
  subscribeToPlan(planId: string, callback: (plan: TravelPlan) => void) {
    const channel = supabase
      .channel(`plan_${planId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'travel_plans',
          filter: `id=eq.${planId}`,
        },
        (payload) => {
          callback(payload.new as TravelPlan);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};

/**
 * 费用管理服务
 */
export const expenseService = {
  /**
   * 获取旅行计划的所有费用
   * @param planId 计划ID
   * @returns 费用列表
   */
  async getExpenses(planId: string) {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('plan_id', planId)
      .order('expense_date', { ascending: false });

    if (error) {
      console.error('获取费用列表失败:', error);
      throw error;
    }

    return data || [];
  },

  /**
   * 添加费用记录
   * @param expense 费用数据
   * @returns 创建的费用记录
   */
  async createExpense(expense: CreateExpenseInput) {
    const { data, error } = await supabase
      .from('expenses')
      .insert(expense as any)
      .select()
      .single();

    if (error) {
      console.error('添加费用记录失败:', error);
      throw error;
    }

    return data as Expense;
  },

  /**
   * 更新费用记录
   * @param id 费用ID
   * @param updates 更新内容
   * @returns 更新后的费用记录
   */
  async updateExpense(id: string, updates: Partial<Expense>) {
    const { data, error } = await supabase
      .from('expenses')
      // @ts-expect-error - Supabase类型推导问题
      .update(updates as any)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('更新费用记录失败:', error);
      throw error;
    }

    return data as Expense;
  },

  /**
   * 删除费用记录
   * @param id 费用ID
   */
  async deleteExpense(id: string) {
    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('删除费用记录失败:', error);
      throw error;
    }
  },

  /**
   * 获取旅行计划的费用统计
   * @param planId 计划ID
   * @returns 费用统计数据
   */
  async getExpenseStats(planId: string): Promise<ExpenseStats> {
    const { data: expenses, error } = await supabase
      .from('expenses')
      .select('amount, category')
      .eq('plan_id', planId);

    if (error) {
      console.error('获取费用统计失败:', error);
      throw error;
    }

    const expensesData = expenses as { amount: number; category: string }[];

    // 计算统计数据
    const stats: ExpenseStats = {
      totalExpenses: expensesData?.reduce((sum, e) => sum + Number(e.amount), 0) || 0,
      expenseCount: expensesData?.length || 0,
      transportation: expensesData?.filter(e => e.category === 'transportation').reduce((sum, e) => sum + Number(e.amount), 0) || 0,
      accommodation: expensesData?.filter(e => e.category === 'accommodation').reduce((sum, e) => sum + Number(e.amount), 0) || 0,
      dining: expensesData?.filter(e => e.category === 'dining').reduce((sum, e) => sum + Number(e.amount), 0) || 0,
      tickets: expensesData?.filter(e => e.category === 'tickets').reduce((sum, e) => sum + Number(e.amount), 0) || 0,
      shopping: expensesData?.filter(e => e.category === 'shopping').reduce((sum, e) => sum + Number(e.amount), 0) || 0,
      other: expensesData?.filter(e => e.category === 'other').reduce((sum, e) => sum + Number(e.amount), 0) || 0,
    };

    return stats;
  },

  /**
   * 获取用户所有旅行的总费用
   * @returns 总费用
   */
  async getUserTotalExpenses(): Promise<number> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('用户未登录');
    }

    const { data: expenses, error } = await supabase
      .from('expenses')
      .select('amount')
      .eq('user_id', user.id);

    if (error) {
      console.error('获取用户总费用失败:', error);
      throw error;
    }

    const expensesData = expenses as { amount: number }[];
    return expensesData?.reduce((sum, e) => sum + Number(e.amount), 0) || 0;
  },
};
