-- ============================================
-- Supabase 数据库设置脚本
-- ============================================
-- 请在 Supabase Dashboard 的 SQL Editor 中执行此脚本

-- 0. 如果 profiles 表已存在，添加新字段
-- 为已存在的表添加旅行偏好字段（如果字段不存在）
DO $$ 
BEGIN
  -- 添加 travel_themes 字段
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'travel_themes'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN travel_themes TEXT[];
  END IF;

  -- 添加 travel_pace 字段
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'travel_pace'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN travel_pace TEXT;
  END IF;

  -- 添加 alibaba_bailian_api_key 字段
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'alibaba_bailian_api_key'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN alibaba_bailian_api_key TEXT;
  END IF;

  -- 添加 xunfei_api_key 字段（已废弃，兼容旧版本）
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'xunfei_api_key'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN xunfei_api_key TEXT;
  END IF;

  -- 添加 xunfei_config 字段（新版本，存储完整配置）
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'xunfei_config'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN xunfei_config TEXT;
  END IF;

  -- 添加 amap_api_key 字段
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'amap_api_key'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN amap_api_key TEXT;
  END IF;
END $$;

-- 1. 创建 profiles 表（如果不存在）
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT,
  phone TEXT,
  travel_themes TEXT[], -- 旅行主题偏好（数组）
  travel_pace TEXT, -- 旅行节奏偏好：relaxed(悠闲), moderate(适中), packed(紧凑)
  api_keys_encrypted TEXT,
  alibaba_bailian_api_key TEXT, -- 阿里百炼 API Key
  xunfei_api_key TEXT, -- 科大讯飞语音识别 API Key (已废弃，兼容旧版本)
  xunfei_config TEXT, -- 科大讯飞完整配置 (新版本: appId, apiKey, apiSecret)
  amap_api_key TEXT, -- 高德地图 API Key
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. 启用 Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. 删除旧的策略（如果存在）
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

-- 4. 创建 RLS 策略
-- 允许用户查看自己的资料
CREATE POLICY "Users can view own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = id);

-- 允许用户更新自己的资料
CREATE POLICY "Users can update own profile" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = id);

-- 允许用户插入自己的资料
CREATE POLICY "Users can insert own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (auth.uid() = id);

-- 5. 创建触发器函数：自动更新 updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 6. 创建触发器
DROP TRIGGER IF EXISTS set_updated_at ON public.profiles;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 7. 创建函数：自动创建用户资料
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', NULL),
    COALESCE(NEW.raw_user_meta_data->>'phone', NULL)
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. 创建触发器：新用户注册时自动创建资料
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 9. 验证设置
SELECT 
  'profiles表已创建' as status,
  COUNT(*) as row_count
FROM public.profiles;

-- 查看 RLS 策略
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'profiles';
