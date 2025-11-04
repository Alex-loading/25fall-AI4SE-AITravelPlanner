import { create } from 'zustand';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import { clearCachedProfile, markCacheForRefresh } from '../utils/profileCache';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, username: string, phone: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  error: null,
  initialize: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    set({ user: user ?? null, isLoading: false, error: null });
    supabase.auth.onAuthStateChange((_, session) => set({ user: session?.user ?? null }));
  },
  signIn: async (email, password) => {
    set({ error: null });
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      set({ error: error.message });
      throw error;
    }

    // 检查邮箱是否已确认
    if (data.user && !data.user.email_confirmed_at) {
      set({ error: '请先确认您的邮箱后再登录', user: null });
      throw new Error('邮箱未确认');
    }

    // 登录成功后，标记需要重新加载用户资料
    markCacheForRefresh();

    set({ user: data.user, error: null });
  },
  signUp: async (email, password, username, phone) => {
    set({ error: null });

    try {
      // 1. 注册用户
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: username,
            phone: phone
          }
        }
      });

      if (error) {
        console.error('注册失败:', error);
        set({ error: error.message });
        throw error;
      }

      console.log('注册成功，用户数据:', data);

      // 2. 创建用户资料
      if (data.user) {
        console.log('开始创建用户资料，用户ID:', data.user.id);
        console.log('邮箱确认状态:', data.user.email_confirmed_at);

        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .insert({
            id: data.user.id,
            username: username,
            phone: phone
          } as any)
          .select();

        if (profileError) {
          console.error('创建用户资料失败:', profileError);
          console.error('错误详情:', {
            message: profileError.message,
            details: profileError.details,
            hint: profileError.hint,
            code: profileError.code
          });
          // 不抛出错误，允许注册继续
        } else {
          console.log('用户资料创建成功:', profileData);
        }
      } else {
        console.warn('注册返回的用户数据为空');
      }

      // 3. 只有在邮箱已确认的情况下才设置用户状态
      // 如果需要邮箱确认，用户需要点击确认链接后重新登录
      if (data.user?.email_confirmed_at) {
        set({ user: data.user, error: null });
      } else {
        // 邮箱未确认，不设置用户状态
        console.log('邮箱未确认，等待用户确认邮箱');
        set({ user: null, error: null });
      }
    } catch (err) {
      console.error('注册过程出错:', err);
      throw err;
    }
  },
  signOut: async () => {
    await supabase.auth.signOut();

    // 登出时清除用户资料缓存
    clearCachedProfile();

    set({ user: null, error: null });
  }
}));


