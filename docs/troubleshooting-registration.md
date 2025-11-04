# Supabase 注册问题排查指南

## 问题：注册后 Supabase 中没有相应的记录

### 可能的原因和解决方案

#### 1. 邮箱验证设置

**问题：** Supabase 默认要求用户验证邮箱后才能完成注册。在验证邮箱之前，用户状态是"待确认"。

**解决方案：**

在 Supabase Dashboard 中：
1. 进入 `Authentication` -> `Providers` -> `Email`
2. 关闭 `Confirm email` 选项（仅用于开发环境）
3. 或者，检查注册时使用的邮箱收件箱，点击验证链接

**检查方法：**
```sql
-- 在 SQL Editor 中执行，查看用户确认状态
SELECT 
  id,
  email,
  email_confirmed_at,
  created_at,
  raw_user_meta_data
FROM auth.users
ORDER BY created_at DESC;
```

#### 2. profiles 表不存在

**问题：** `profiles` 表可能还没有在 Supabase 中创建。

**解决方案：**

执行 `docs/supabase-setup.sql` 中的 SQL 脚本：
1. 打开 Supabase Dashboard
2. 进入 `SQL Editor`
3. 创建新查询
4. 复制粘贴 `supabase-setup.sql` 的内容
5. 点击 `Run` 执行

#### 3. Row Level Security (RLS) 策略问题

**问题：** RLS 策略可能阻止了插入操作。

**检查 RLS 状态：**
```sql
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'profiles';
```

**检查 RLS 策略：**
```sql
SELECT * FROM pg_policies WHERE tablename = 'profiles';
```

**临时禁用 RLS（仅用于测试）：**
```sql
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
```

#### 4. 权限问题

**问题：** 匿名用户可能没有插入 profiles 表的权限。

**解决方案：**
```sql
-- 授予公开角色对 profiles 表的访问权限
GRANT ALL ON public.profiles TO anon;
GRANT ALL ON public.profiles TO authenticated;
```

### 推荐的完整设置流程

#### 方案 A：使用数据库触发器（推荐）

这种方式更可靠，因为在用户注册时自动创建 profile：

1. 执行 `docs/supabase-setup.sql` 中的完整脚本
2. 触发器会在用户注册时自动创建 profile 记录
3. 用户元数据（username, phone）会从注册时传入的 `options.data` 中读取

#### 方案 B：在应用代码中创建（当前方式）

如果选择在应用代码中创建 profile，需要注意：

1. 确保 `profiles` 表已创建
2. 确保 RLS 策略允许插入
3. 检查邮箱验证设置
4. 查看浏览器控制台的错误信息

### 调试步骤

1. **打开浏览器开发者工具**
   - 按 F12
   - 切换到 `Console` 标签页
   - 尝试注册新用户
   - 查看控制台输出的日志

2. **查看详细的错误信息**
   
   代码中已添加详细的日志输出：
   - `注册成功，用户数据:` - 显示注册返回的数据
   - `开始创建用户资料，用户ID:` - 显示要创建的资料
   - `创建用户资料失败:` - 显示详细的错误信息
   - `用户资料创建成功:` - 显示创建成功的数据

3. **在 Supabase 中检查数据**

   ```sql
   -- 查看所有用户
   SELECT * FROM auth.users ORDER BY created_at DESC;
   
   -- 查看所有资料
   SELECT * FROM public.profiles ORDER BY created_at DESC;
   
   -- 查看用户和资料的关联
   SELECT 
     u.id,
     u.email,
     u.email_confirmed_at,
     p.username,
     p.phone,
     p.created_at as profile_created_at
   FROM auth.users u
   LEFT JOIN public.profiles p ON u.id = p.id
   ORDER BY u.created_at DESC;
   ```

4. **测试直接插入**

   ```sql
   -- 手动插入一条测试数据（使用实际的用户 ID）
   INSERT INTO public.profiles (id, username, phone)
   VALUES ('你的用户ID', '测试用户', '13800138000');
   ```

   如果这个插入失败，说明是权限或 RLS 问题。

### 开发环境快速设置

对于开发环境，可以使用这个简化的设置：

```sql
-- 1. 创建表
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. 暂时禁用 RLS（仅开发环境）
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- 3. 关闭邮箱验证
-- 在 Dashboard: Authentication -> Providers -> Email -> 关闭 "Confirm email"
```

### 检查清单

- [ ] 已执行 `supabase-setup.sql` 脚本
- [ ] 已关闭邮箱验证（或已验证邮箱）
- [ ] RLS 策略配置正确
- [ ] 已查看浏览器控制台的日志
- [ ] 已在 Supabase Dashboard 中检查 auth.users 表
- [ ] 已在 Supabase Dashboard 中检查 profiles 表

### 联系支持

如果以上步骤都无法解决问题，请提供以下信息：
1. 浏览器控制台的完整错误日志
2. Supabase Dashboard 中 auth.users 表的查询结果
3. Supabase Dashboard 中 profiles 表的查询结果
4. RLS 策略的配置截图
