# Dashboard 真实数据快速上手指南

## 🚀 快速开始

### 步骤 1: 执行数据库迁移

1. 登录 [Supabase Dashboard](https://app.supabase.com)
2. 选择你的项目
3. 点击左侧菜单的 **SQL Editor**
4. 点击 **+ New query**
5. 复制粘贴以下文件的内容:
   ```
   docs/database-migration-travel-plans.sql
   ```
6. 点击 **Run** 执行脚本

### 步骤 2: 验证表是否创建成功

1. 在左侧菜单点击 **Table Editor**
2. 检查是否看到以下表:
   - ✅ `travel_plans`
   - ✅ `expenses`
   - ✅ `profiles` (已存在)

### 步骤 3: 启动应用并测试

```bash
cd frontend
npm run dev
```

访问 http://localhost:5173 并:
1. 登录系统
2. 查看首页 Dashboard
3. 如果看到 "还没有旅行计划"，说明数据库配置成功！

---

## 🧪 添加测试数据 (可选)

### 获取你的用户 ID

1. 在 Supabase Dashboard 中:
2. 点击 **Authentication** > **Users**
3. 找到你的账号，复制 **User UID**

### 插入测试数据

在 SQL Editor 中执行 (替换 `YOUR_USER_ID`):

```sql
-- 替换这里的 YOUR_USER_ID
INSERT INTO public.travel_plans (user_id, title, destination, start_date, end_date, total_budget, travelers_count, status)
VALUES 
  ('YOUR_USER_ID', '日本东京5日游', '东京', '2025-12-01', '2025-12-05', 10000, 2, 'planning'),
  ('YOUR_USER_ID', '成都-九寨沟7日游', '成都', '2025-11-15', '2025-11-21', 8000, 4, 'confirmed'),
  ('YOUR_USER_ID', '北京深度游', '北京', '2025-10-01', '2025-10-05', 5000, 1, 'completed');

-- 添加费用记录
INSERT INTO public.expenses (plan_id, user_id, amount, category, description)
VALUES 
  ((SELECT id FROM public.travel_plans WHERE user_id = 'YOUR_USER_ID' AND title = '北京深度游' LIMIT 1), 
   'YOUR_USER_ID', 1200, 'transportation', '高铁往返票'),
  ((SELECT id FROM public.travel_plans WHERE user_id = 'YOUR_USER_ID' AND title = '北京深度游' LIMIT 1), 
   'YOUR_USER_ID', 2400, 'accommodation', '4晚酒店'),
  ((SELECT id FROM public.travel_plans WHERE user_id = 'YOUR_USER_ID' AND title = '北京深度游' LIMIT 1), 
   'YOUR_USER_ID', 800, 'dining', '餐饮费用'),
  ((SELECT id FROM public.travel_plans WHERE user_id = 'YOUR_USER_ID' AND title = '北京深度游' LIMIT 1), 
   'YOUR_USER_ID', 300, 'tickets', '故宫门票');
```

### 刷新页面

回到应用，刷新 Dashboard 页面，你应该能看到:
- 📝 计划中的旅行: 2
- ✨ 已完成的旅行: 1
- 💰 累计旅行花费: ¥4,700

---

## 🎯 功能验证清单

- [ ] Dashboard 显示统计卡片
- [ ] 统计数据从数据库加载
- [ ] 显示旅行计划列表
- [ ] 点击计划可跳转 (暂时会 404，计划详情页待开发)
- [ ] 空状态显示正常
- [ ] 加载状态显示正常
- [ ] 错误提示正常

---

## ❓ 常见问题

### Q: 数据库迁移失败怎么办?

**A**: 检查以下几点:
1. 确保 SQL 语法正确
2. 检查是否已存在同名表 (可以先删除旧表)
3. 查看错误信息，根据提示修复

### Q: Dashboard 不显示数据?

**A**: 可能的原因:
1. 用户未登录 - 请先登录
2. 数据库为空 - 插入测试数据
3. API 错误 - 检查浏览器控制台

### Q: 如何清空测试数据?

**A**: 在 SQL Editor 中执行:
```sql
DELETE FROM public.expenses WHERE user_id = 'YOUR_USER_ID';
DELETE FROM public.travel_plans WHERE user_id = 'YOUR_USER_ID';
```

---

## 📞 需要帮助?

查看详细文档: `docs/dashboard-real-data-implementation.md`

---

**祝你使用愉快! 🎉**
