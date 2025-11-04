# AI 智能旅行规划助手 - 前端

## 开发启动

1. 安装依赖
```bash
npm install
```

2. 配置环境变量（在 frontend 目录创建 `.env.local`）
```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_AMAP_WEB_KEY=your_amap_web_key
```

3. 启动
```bash
npm run dev
```

### Supabase 初始化（一次性）
- 创建 Supabase 项目，获取 `PROJECT URL` 与 `anon key`
- 在 SQL Editor 执行表结构与 RLS（参见 docs/技术选型与架构设计文档.md 的 5.1/3.2 小节）
- 开启 `travel_plans`, `profiles`, `expenses` 的 RLS 策略

## 技术栈
- React 18 + TypeScript + Vite
- Ant Design 5
- React Router v6
- Zustand
- Supabase JS

## 目录结构（节选）
```
src/
  components/
    layout/
      AppLayout.tsx
      Sidebar.tsx
  pages/
    Login.tsx
    Dashboard.tsx
    CreatePlan.tsx
    PlanDetail.tsx
    Budget.tsx
    Settings.tsx
  services/
    supabase.ts
  stores/
    authStore.ts
  types/
    database.types.ts
  styles/
    global.css
```

## 后续计划
- 接入 Supabase Edge Functions：行程生成、费用分析
- 集成高德地图 JS API（使用 `VITE_AMAP_WEB_KEY`）
- 完善认证流程与受保护路由


