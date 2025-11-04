-- 高德地图安全密钥字段迁移脚本
-- 创建时间: 2025年11月4日
-- 用途: 为 profiles 表添加 amap_security_key 字段，用于存储高德地图安全密钥(securityJsCode)

-- 添加安全密钥字段
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS amap_security_key text;

-- 添加注释
COMMENT ON COLUMN public.profiles.amap_security_key IS '高德地图安全密钥(securityJsCode)，Base64编码存储';

-- 验证字段是否添加成功
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'profiles'
  AND column_name = 'amap_security_key';
