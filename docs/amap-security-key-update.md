# 高德地图安全密钥功能更新说明

## 更新日期
2025年11月4日

## 更新背景

根据高德地图官方要求,从 2021年12月2日 起申请的 Web Key 必须配合安全密钥(securityJsCode)一起使用。之前系统仅配置了 Web Key,导致地图一直显示"加载中"状态,无法正常初始化。

## 问题分析

### 原问题
- **现象**: 地图预览区域始终显示"地图加载中..."
- **原因**: 仅配置了 Web Key,未配置安全密钥,导致高德地图 SDK 加载失败
- **参考文档**: https://lbs.amap.com/api/javascript-api-v2/guide/abc/jscode

### 官方要求
高德地图 JavaScript API 2.0 需要在加载 SDK 前设置安全配置:

```javascript
window._AMapSecurityConfig = {
  securityJsCode: '您的安全密钥'
};
```

## 更新内容

### 1. 数据库变更

**文件**: `docs/database-migration-amap-security-key.sql`

为 `profiles` 表添加新字段:
- `amap_security_key`: 存储高德地图安全密钥

```sql
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS amap_security_key text;
```

### 2. 后端服务更新

**文件**: `frontend/src/services/apiKeyService.ts`

新增函数:
- `saveAmapSecurityKey()`: 保存安全密钥到数据库
- `getAmapSecurityKey()`: 从数据库读取安全密钥

### 3. 设置页面更新

**文件**: `frontend/src/pages/Settings.tsx`

**新增状态**:
- `amapSecurityKeyLoading`: 安全密钥保存加载状态
- `hasAmapSecurityKey`: 是否已配置安全密钥
- `amapSecurityKeyForm`: 安全密钥表单实例

**新增函数**:
- `handleSaveAmapSecurityKey()`: 保存安全密钥的处理函数

**UI 变更**:
- 高德地图配置卡片新增警告提示,说明需要两个密钥
- 新增独立的安全密钥输入表单
- 状态显示分为"Web Key状态"和"安全密钥状态"

### 4. 地图加载逻辑更新

**文件**: `frontend/src/pages/PlanDetail.tsx`

**类型声明更新**:
```typescript
interface Window {
  _AMapSecurityConfig?: {
    securityJsCode?: string;
    serviceHost?: string;
  };
}
```

**loadAmapScript 函数更新**:
- 新增 `securityKey` 参数
- 在加载 SDK 前设置 `window._AMapSecurityConfig`
- 添加控制台日志用于调试

**状态管理**:
- 新增 `amapSecurityKey` 状态
- 获取密钥时同时获取 Web Key 和安全密钥
- 检查两个密钥是否都已配置

**初始化逻辑**:
- `useEffect` 依赖项增加 `amapSecurityKey`
- 只有两个密钥都存在时才初始化地图
- 改进错误提示信息

**UI 提示更新**:
- 未配置密钥时的警告信息更详细
- 列出需要配置的两个密钥及其作用

### 5. 文档更新

新增文档:
- `docs/amap-key-setup-guide.md`: 详细的高德地图密钥配置指南
- `docs/database-migration-amap-security-key.sql`: 数据库迁移脚本

## 使用指南

### 用户操作步骤

1. **获取密钥**:
   - 访问 [高德开放平台](https://console.amap.com/)
   - 创建应用并添加 Web 服务(JS API) Key
   - 获取 Web Key 和安全密钥

2. **配置系统**:
   - 登录系统,进入"设置"页面
   - 找到"高德地图"配置区域
   - 填写"高德地图 Web Key"并保存
   - 填写"高德地图安全密钥"并保存
   - 确认两个状态都显示"✅ 已配置"

3. **验证功能**:
   - 进入任意行程详情页
   - 查看地图预览区域是否正常显示
   - 检查行程节点是否在地图上标注

### 开发者操作步骤

1. **执行数据库迁移**:
   ```sql
   -- 在 Supabase SQL Editor 中执行
   -- 文件: docs/database-migration-amap-security-key.sql
   ALTER TABLE public.profiles
   ADD COLUMN IF NOT EXISTS amap_security_key text;
   ```

2. **更新代码**:
   - 拉取最新代码
   - 确保所有修改的文件都已更新

3. **测试验证**:
   - 启动开发服务器
   - 配置测试用的高德地图密钥
   - 验证地图加载和标注功能

## 技术细节

### 安全密钥设置时机

安全密钥必须在加载高德地图 SDK **之前**设置:

```javascript
// ✅ 正确: 先设置安全配置
window._AMapSecurityConfig = {
  securityJsCode: 'your-security-key'
};

// 然后加载 SDK
const script = document.createElement('script');
script.src = `https://webapi.amap.com/maps?v=2.0&key=${webKey}`;
document.body.appendChild(script);

// ❌ 错误: 在加载 SDK 后设置无效
```

### 密钥存储

- Web Key 和安全密钥都使用 Base64 编码存储在数据库中
- 读取时自动解码
- 前端使用时直接传递明文(HTTPS 加密传输)

### 控制台日志

为了便于调试,添加了以下日志:

```javascript
console.log('[PlanDetail] 已设置高德地图安全密钥');
console.log('[PlanDetail] 开始加载高德地图 SDK...');
console.log('[PlanDetail] 高德地图 SDK 加载成功');
console.log('[PlanDetail] 高德地图初始化成功');
```

如果地图无法加载,可查看浏览器控制台的错误信息。

## 常见问题

### Q: 执行数据库迁移后是否需要重启服务?

A: 不需要,Supabase 实时生效。但建议刷新前端页面。

### Q: 已有用户需要重新配置吗?

A: 是的,所有用户都需要在设置页面补充配置安全密钥。

### Q: 如果只配置了 Web Key 会怎样?

A: 地图将无法加载,页面会显示警告提示"尚未配置高德地图密钥"。

### Q: 安全密钥和 Web Key 可以使用同一个吗?

A: 不可以,它们是两个不同的值,在高德开放平台控制台中分别获取。

## 影响范围

- **用户侧**: 需要在设置页面补充配置安全密钥
- **开发侧**: 需要执行数据库迁移脚本
- **功能**: 地图预览功能从此版本开始可以正常工作

## 相关链接

- [高德地图 JS API 安全密钥使用](https://lbs.amap.com/api/javascript-api-v2/guide/abc/jscode)
- [高德开放平台控制台](https://console.amap.com/)
- [项目配置指南](./amap-key-setup-guide.md)
