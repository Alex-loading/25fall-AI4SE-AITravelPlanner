# 邮箱确认功能配置指南

## 概述

系统现在支持邮箱确认功能。用户注册后需要点击邮箱中的确认链接才能登录系统。

## 功能实现

### 1. 注册流程
- 用户填写注册表单（用户名、手机号、邮箱、密码）
- 提交后，系统发送确认邮件到用户邮箱
- 显示提示信息，告知用户查看邮箱
- 用户状态设置为未激活，无法直接进入系统

### 2. 邮箱确认
- 用户点击邮件中的确认链接
- Supabase 自动确认邮箱（设置 `email_confirmed_at`）
- 用户可以使用邮箱和密码登录

### 3. 登录验证
- 检查用户邮箱是否已确认
- 未确认的用户无法登录，显示错误提示
- 已确认的用户正常登录并进入系统

### 4. 路由保护
- 所有受保护的路由都会检查邮箱确认状态
- 未确认用户会被自动登出并重定向到登录页

## Supabase 配置

### 开发环境（无需邮箱确认）

如果你在开发环境中不想要邮箱确认功能，可以：

1. 进入 Supabase Dashboard
2. 导航到 `Authentication` -> `Providers` -> `Email`
3. 关闭 `Confirm email` 选项
4. 保存设置

### 生产环境（启用邮箱确认）

1. 进入 Supabase Dashboard
2. 导航到 `Authentication` -> `Providers` -> `Email`
3. 确保 `Confirm email` 选项已开启
4. 配置邮件模板（可选）：
   - 导航到 `Authentication` -> `Email Templates`
   - 自定义 `Confirm signup` 模板
   - 可以修改邮件标题、内容和样式

### 自定义确认邮件模板

默认模板示例：
```html
<h2>确认您的邮箱</h2>
<p>感谢您注册 AI 旅行规划助手！</p>
<p>请点击下面的按钮确认您的邮箱地址：</p>
<p><a href="{{ .ConfirmationURL }}">确认邮箱</a></p>
<p>如果您没有注册，请忽略此邮件。</p>
```

您可以在 Supabase Dashboard 中自定义这个模板。

### 确认链接重定向

在 `Authentication` -> `URL Configuration` 中配置：
- **Site URL**: 您的应用首页 URL（例如：`http://localhost:5173`）
- **Redirect URLs**: 允许的重定向 URL 列表

确认后，用户会被重定向到 Site URL 或指定的重定向 URL。

## 用户体验流程

### 注册成功后
```
┌─────────────────────────────────────┐
│  ✓ 注册成功！                        │
│                                     │
│  我们已向 user@example.com 发送了   │
│  确认邮件。                          │
│                                     │
│  请查看您的邮箱并点击确认链接以     │
│  完成注册。                          │
│                                     │
│  确认后，请使用您的邮箱和密码登录。 │
└─────────────────────────────────────┘
```

### 未确认邮箱尝试登录
```
┌─────────────────────────────────────┐
│  ✗ 请先确认您的邮箱后再登录          │
└─────────────────────────────────────┘
```

## 测试流程

### 1. 测试注册（启用邮箱确认）

```bash
# 1. 确保 Supabase 启用了邮箱确认
# 2. 注册新用户
# 3. 检查是否收到确认邮件
# 4. 验证无法直接登录
# 5. 点击邮件中的确认链接
# 6. 验证可以成功登录
```

### 2. 检查数据库状态

```sql
-- 查看用户确认状态
SELECT 
  id,
  email,
  email_confirmed_at,
  created_at,
  raw_user_meta_data
FROM auth.users
ORDER BY created_at DESC;

-- email_confirmed_at 为 NULL = 未确认
-- email_confirmed_at 有值 = 已确认
```

### 3. 手动确认用户（仅用于测试）

```sql
-- 在开发环境中手动确认用户
UPDATE auth.users
SET email_confirmed_at = NOW()
WHERE email = 'user@example.com';
```

## 常见问题

### Q1: 收不到确认邮件怎么办？

**检查项：**
1. 查看垃圾邮件/广告邮件文件夹
2. 确认邮箱地址输入正确
3. 检查 Supabase 的邮件发送日志（Dashboard -> Logs）
4. 确认 Supabase 项目的邮件服务已启用

**解决方案：**
- 在开发环境中，可以临时关闭邮箱确认
- 或者使用上面的 SQL 手动确认用户

### Q2: 确认链接点击后显示错误？

**可能原因：**
1. 链接已过期（默认24小时）
2. 链接已被使用
3. 重定向 URL 配置错误

**解决方案：**
1. 重新注册或请求新的确认邮件
2. 检查 Supabase 的 URL Configuration

### Q3: 如何重新发送确认邮件？

目前需要用户重新注册。未来可以添加"重新发送确认邮件"功能：

```typescript
// 示例代码（需要实现）
const resendConfirmation = async (email: string) => {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email
  });
  if (error) {
    console.error('发送失败:', error);
  } else {
    message.success('确认邮件已重新发送');
  }
};
```

### Q4: 在生产环境如何配置自定义邮件发送？

Supabase 允许配置自定义 SMTP 服务器：
1. 进入 `Project Settings` -> `Auth`
2. 找到 `SMTP Settings`
3. 配置您自己的邮件服务器（如 SendGrid, AWS SES, 等）

## 安全建议

1. **生产环境必须启用邮箱确认** - 防止恶意注册和垃圾账号
2. **设置合理的确认链接过期时间** - 默认24小时
3. **限制注册频率** - 防止滥用（可在 Supabase 中配置）
4. **监控邮件发送** - 定期检查邮件发送日志

## 代码实现说明

### 关键检查点

1. **authStore.ts - signUp()**
   - 注册后检查 `email_confirmed_at`
   - 未确认时不设置用户状态

2. **authStore.ts - signIn()**
   - 登录时检查 `email_confirmed_at`
   - 未确认时拒绝登录

3. **App.tsx - ProtectedRoute**
   - 路由保护层面检查邮箱确认状态
   - 未确认用户自动登出

4. **Login.tsx**
   - 显示友好的确认提示
   - 提供清晰的下一步操作指引

## 总结

邮箱确认功能现在已完整实现，确保：
- ✅ 用户注册后必须确认邮箱
- ✅ 未确认用户无法登录
- ✅ 未确认用户无法访问受保护的路由
- ✅ 提供清晰的用户提示和引导
- ✅ 开发环境可以灵活配置（开启/关闭）
