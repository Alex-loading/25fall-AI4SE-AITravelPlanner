-- ============================================
-- 旅行计划和费用管理数据库迁移脚本
-- ============================================
-- 请在 Supabase Dashboard 的 SQL Editor 中执行此脚本

-- 1. 创建 travel_plans 表（旅行计划表）
CREATE TABLE IF NOT EXISTS public.travel_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- 基本信息
  title TEXT NOT NULL,
  destination TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_budget NUMERIC(10, 2) DEFAULT 0,
  travelers_count INTEGER DEFAULT 1,
  
  -- 行程数据（完整JSON）
  plan_data JSONB,
  
  -- 状态
  status TEXT DEFAULT 'planning' CHECK (status IN ('planning', 'confirmed', 'ongoing', 'completed', 'cancelled')),
  is_public BOOLEAN DEFAULT false,
  
  -- 时间戳
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- 约束
  CONSTRAINT valid_date_range CHECK (end_date >= start_date),
  CONSTRAINT valid_budget CHECK (total_budget >= 0),
  CONSTRAINT valid_travelers CHECK (travelers_count > 0)
);

-- 2. 创建索引
CREATE INDEX IF NOT EXISTS idx_travel_plans_user_id ON public.travel_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_travel_plans_status ON public.travel_plans(status);
CREATE INDEX IF NOT EXISTS idx_travel_plans_start_date ON public.travel_plans(start_date DESC);
CREATE INDEX IF NOT EXISTS idx_travel_plans_plan_data ON public.travel_plans USING GIN (plan_data);

-- 3. 启用 Row Level Security (RLS)
ALTER TABLE public.travel_plans ENABLE ROW LEVEL SECURITY;

-- 4. 删除旧的 RLS 策略（如果存在）
DROP POLICY IF EXISTS "Users can view own plans or public plans" ON public.travel_plans;
DROP POLICY IF EXISTS "Users can create own plans" ON public.travel_plans;
DROP POLICY IF EXISTS "Users can update own plans" ON public.travel_plans;
DROP POLICY IF EXISTS "Users can delete own plans" ON public.travel_plans;

-- 5. 创建 RLS 策略 - 旅行计划
-- 允许用户查看自己的计划或公开的计划
CREATE POLICY "Users can view own plans or public plans" 
ON public.travel_plans 
FOR SELECT 
USING (auth.uid() = user_id OR is_public = true);

-- 允许用户创建自己的计划
CREATE POLICY "Users can create own plans" 
ON public.travel_plans 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- 允许用户更新自己的计划
CREATE POLICY "Users can update own plans" 
ON public.travel_plans 
FOR UPDATE 
USING (auth.uid() = user_id);

-- 允许用户删除自己的计划
CREATE POLICY "Users can delete own plans" 
ON public.travel_plans 
FOR DELETE 
USING (auth.uid() = user_id);

-- 6. 创建触发器：自动更新 updated_at
CREATE OR REPLACE FUNCTION public.handle_travel_plans_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_travel_plans_updated_at ON public.travel_plans;
CREATE TRIGGER set_travel_plans_updated_at
  BEFORE UPDATE ON public.travel_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_travel_plans_updated_at();

-- 7. 创建 expenses 表（费用记录表）
CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES public.travel_plans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- 费用信息
  amount NUMERIC(10, 2) NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('transportation', 'accommodation', 'dining', 'tickets', 'shopping', 'other')),
  description TEXT,
  expense_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  location TEXT,
  receipt_url TEXT,
  
  -- 时间戳
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- 约束
  CONSTRAINT valid_amount CHECK (amount >= 0)
);

-- 8. 创建索引 - 费用
CREATE INDEX IF NOT EXISTS idx_expenses_plan_id ON public.expenses(plan_id);
CREATE INDEX IF NOT EXISTS idx_expenses_user_id ON public.expenses(user_id);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON public.expenses(category);
CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON public.expenses(expense_date DESC);

-- 9. 启用 Row Level Security (RLS) - 费用
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- 10. 删除旧的 RLS 策略（如果存在）
DROP POLICY IF EXISTS "Users can view own expenses" ON public.expenses;
DROP POLICY IF EXISTS "Users can create own expenses" ON public.expenses;
DROP POLICY IF EXISTS "Users can update own expenses" ON public.expenses;
DROP POLICY IF EXISTS "Users can delete own expenses" ON public.expenses;

-- 11. 创建 RLS 策略 - 费用
CREATE POLICY "Users can view own expenses" 
ON public.expenses 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own expenses" 
ON public.expenses 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own expenses" 
ON public.expenses 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own expenses" 
ON public.expenses 
FOR DELETE 
USING (auth.uid() = user_id);

-- 12. 创建触发器：自动更新 expenses 的 updated_at
CREATE OR REPLACE FUNCTION public.handle_expenses_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_expenses_updated_at ON public.expenses;
CREATE TRIGGER set_expenses_updated_at
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_expenses_updated_at();

-- 13. 创建视图：用户旅行统计
CREATE OR REPLACE VIEW public.user_travel_stats AS
SELECT 
  user_id,
  COUNT(*) as total_plans,
  COUNT(*) FILTER (WHERE status = 'planning') as planning_count,
  COUNT(*) FILTER (WHERE status = 'confirmed') as confirmed_count,
  COUNT(*) FILTER (WHERE status = 'ongoing') as ongoing_count,
  COUNT(*) FILTER (WHERE status = 'completed') as completed_count,
  COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled_count,
  SUM(total_budget) as total_budget_sum,
  AVG(total_budget) as avg_budget
FROM public.travel_plans
GROUP BY user_id;

-- 14. 创建视图：费用统计（按计划）
CREATE OR REPLACE VIEW public.plan_expense_stats AS
SELECT 
  plan_id,
  user_id,
  COUNT(*) as expense_count,
  SUM(amount) as total_expenses,
  SUM(amount) FILTER (WHERE category = 'transportation') as transportation_total,
  SUM(amount) FILTER (WHERE category = 'accommodation') as accommodation_total,
  SUM(amount) FILTER (WHERE category = 'dining') as dining_total,
  SUM(amount) FILTER (WHERE category = 'tickets') as tickets_total,
  SUM(amount) FILTER (WHERE category = 'shopping') as shopping_total,
  SUM(amount) FILTER (WHERE category = 'other') as other_total
FROM public.expenses
GROUP BY plan_id, user_id;

-- 15. 验证设置
SELECT 
  'travel_plans 表已创建' as status,
  COUNT(*) as row_count
FROM public.travel_plans;

SELECT 
  'expenses 表已创建' as status,
  COUNT(*) as row_count
FROM public.expenses;

-- 16. 查看 RLS 策略
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename IN ('travel_plans', 'expenses')
ORDER BY tablename, policyname;

-- 17. 插入示例数据（可选，仅用于测试）
-- 注意：请替换 'YOUR_USER_ID' 为实际的用户 UUID
/*
INSERT INTO public.travel_plans (user_id, title, destination, start_date, end_date, total_budget, travelers_count, status)
VALUES 
  ('YOUR_USER_ID', '日本东京5日游', '东京', '2025-12-01', '2025-12-05', 10000, 2, 'planning'),
  ('YOUR_USER_ID', '成都-九寨沟7日游', '成都', '2025-11-15', '2025-11-21', 8000, 4, 'confirmed');
*/
