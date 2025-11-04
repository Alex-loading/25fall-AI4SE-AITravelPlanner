-- ============================================
-- 科大讯飞配置字段迁移脚本
-- ============================================
-- 用途：添加 xunfei_config 字段以支持完整的科大讯飞配置
-- 执行位置：Supabase Dashboard -> SQL Editor
-- 日期：2025-11-04

-- 添加 xunfei_config 字段
DO $$ 
BEGIN
  -- 添加 xunfei_config 字段（新版本，存储完整配置）
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'xunfei_config'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN xunfei_config TEXT;
    RAISE NOTICE '✓ 已添加 xunfei_config 字段';
  ELSE
    RAISE NOTICE '✓ xunfei_config 字段已存在，跳过';
  END IF;
END $$;

-- 验证字段是否添加成功
SELECT 
  column_name, 
  data_type, 
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'profiles'
  AND column_name IN ('xunfei_api_key', 'xunfei_config')
ORDER BY column_name;

-- 说明：
-- xunfei_api_key: 旧版本字段，保留以兼容旧数据
-- xunfei_config: 新版本字段，存储 JSON 格式的完整配置 {appId, apiKey, apiSecret}
