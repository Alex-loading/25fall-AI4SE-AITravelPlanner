# Supabase 快速检查脚本

## 在 Supabase SQL Editor 中执行以下查询

### 1. 检查 profiles 表是否存在
```sql
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'profiles'
) as profiles_table_exists;
```

### 2. 查看 profiles 表结构
```sql
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY ordinal_position;
```

### 3. 检查 RLS 状态
```sql
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables 
WHERE tablename = 'profiles';
```

### 4. 查看 RLS 策略
```sql
SELECT 
  policyname,
  cmd as command,
  permissive,
  roles
FROM pg_policies 
WHERE tablename = 'profiles';
```

### 5. 查看最近注册的用户
```sql
SELECT 
  id,
  email,
  email_confirmed_at,
  raw_user_meta_data,
  created_at
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 5;
```

### 6. 查看所有用户资料
```sql
SELECT * FROM public.profiles 
ORDER BY created_at DESC;
```

### 7. 检查用户和资料的关联
```sql
SELECT 
  u.id,
  u.email,
  u.email_confirmed_at,
  u.raw_user_meta_data->>'username' as metadata_username,
  u.raw_user_meta_data->>'phone' as metadata_phone,
  p.username as profile_username,
  p.phone as profile_phone,
  p.created_at as profile_created_at
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
ORDER BY u.created_at DESC
LIMIT 10;
```

### 8. 检查触发器
```sql
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE event_object_table IN ('users', 'profiles')
ORDER BY event_object_table, trigger_name;
```

## 最可能的问题

### 问题 1: 邮箱未验证
**现象:** auth.users 表中有记录，但 email_confirmed_at 为 NULL  
**解决:** 
- 方案 A: 在 Dashboard -> Authentication -> Providers -> Email 中关闭 "Confirm email"
- 方案 B: 查看邮箱并点击验证链接

### 问题 2: profiles 表不存在
**现象:** 执行查询1返回 false  
**解决:** 执行 `supabase-setup.sql` 脚本

### 问题 3: RLS 阻止插入
**现象:** rowsecurity 为 true，但没有正确的策略  
**解决:** 执行 `supabase-setup.sql` 中的 RLS 策略部分

### 问题 4: 没有自动创建触发器
**现象:** 用户注册成功但 profiles 表为空  
**解决:** 执行 `supabase-setup.sql` 中的触发器部分

## 临时解决方案（开发环境）

如果你只是想快速测试，可以执行：

```sql
-- 禁用 RLS（仅开发环境！）
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- 手动创建资料记录（使用实际的用户ID和数据）
INSERT INTO public.profiles (id, username, phone)
VALUES (
  '你的用户ID',  -- 从 auth.users 表获取
  '测试用户',
  '13800138000'
);
```
