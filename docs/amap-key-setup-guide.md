# 高德地图密钥配置指南

## 更新日期
2025年11月4日

## 问题背景

### 原问题现象
- 地图预览区域一直显示"地图加载中..."
- 浏览器控制台可能出现高德地图相关错误
- 地图SDK加载失败

### 根本原因
根据高德地图官方文档要求：**从2021年12月2日起申请的Web Key必须配合安全密钥(securityJsCode)一起使用**。

之前系统仅配置了Web Key，未配置安全密钥，导致地图SDK加载失败。

### 官方文档
- [JS API 安全密钥使用指南](https://lbs.amap.com/api/javascript-api-v2/guide/abc/jscode)

---

## 解决方案

### 一、高德开放平台获取密钥

#### 1. 注册/登录高德开放平台
访问 [高德开放平台控制台](https://console.amap.com/)

#### 2. 创建应用
- 进入"应用管理" → "我的应用"
- 点击"创建新应用"
- 填写应用名称和应用类型

#### 3. 添加Key
- 在应用详情中点击"添加Key"
- 选择服务平台：**Web端(JS API)**
- 填写Key名称
- 提交创建

#### 4. 获取密钥
创建成功后，在Key列表中可以看到：
- **Key值** (这就是Web Key / JS API Key)
- **安全密钥** (点击"查看"可以看到securityJsCode)

> ⚠️ **重要**: 两个密钥都需要复制保存，稍后会用到

---

### 二、数据库迁移

#### 执行迁移脚本

1. 登录 Supabase 控制台
2. 进入 SQL Editor
3. 执行以下SQL脚本：

```sql
-- 为 profiles 表添加安全密钥字段
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS amap_security_key text;

-- 添加注释
COMMENT ON COLUMN public.profiles.amap_security_key IS '高德地图安全密钥(securityJsCode)，Base64编码存储';
```

或直接执行项目中的迁移文件：
```
docs/database-migration-amap-security-key.sql
```

#### 验证迁移结果

执行以下查询验证字段是否添加成功：

```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'profiles'
  AND column_name = 'amap_security_key';
```

---

### 三、系统配置密钥

#### 1. 登录系统
使用您的账号登录 AI Travel Planner 系统

#### 2. 进入设置页面
点击侧边栏的"⚙️ 设置"菜单

#### 3. 配置高德地图密钥

找到"🔑 API密钥配置"部分的"高德地图"卡片：

**步骤1：配置Web Key**
- 在"高德地图 Web Key (JS API Key)"输入框中粘贴您的Web Key
- 点击"💾 保存高德地图 Web Key"按钮
- 等待提示"高德地图 Web Key保存成功"

**步骤2：配置安全密钥**
- 在"高德地图安全密钥 (securityJsCode)"输入框中粘贴您的安全密钥
- 点击"💾 保存高德地图安全密钥"按钮
- 等待提示"高德地图安全密钥保存成功"

**步骤3：验证状态**
确认配置卡片顶部显示：
- Web Key状态: ✅ 已配置
- 安全密钥状态: ✅ 已配置

---

### 四、验证功能

#### 1. 查看行程详情
- 进入"📊 仪表盘"
- 点击任意行程卡片查看详情

#### 2. 检查地图预览
在行程详情页面，查看"🗺️ 当日行程地图预览"部分：
- ✅ 地图正常加载显示
- ✅ 行程节点在地图上标注
- ✅ 节点之间有路线连线

#### 3. 查看浏览器控制台
按F12打开开发者工具，查看Console：
- 应该看到 `[PlanDetail] ✓ 已设置高德地图安全密钥`
- 应该看到 `[PlanDetail] ✓ 高德地图 SDK 加载成功`
- 应该看到 `[PlanDetail] ✓ 高德地图初始化成功`
- ❌ 不应该有高德地图相关的错误信息

---

## 技术实现细节

### 关键修改点

#### 1. Window类型扩展 (PlanDetail.tsx)
```typescript
declare global {
  interface Window {
    AMap?: any;
    _AMapSecurityConfig?: {
      securityJsCode?: string;
      serviceHost?: string;
    };
  }
}
```

#### 2. 安全密钥设置 (PlanDetail.tsx)
```typescript
// ✅ 必须在加载SDK之前设置
if (securityKey) {
  window._AMapSecurityConfig = {
    securityJsCode: securityKey
  };
}

// 然后再加载SDK
script.src = `https://webapi.amap.com/maps?v=2.0&key=${key}`;
```

#### 3. API Key服务函数 (apiKeyService.ts)
```typescript
// 保存安全密钥
export const saveAmapSecurityKey = async (
  userId: string,
  securityKey: string
): Promise<{ success: boolean; error?: string }> => { ... }

// 获取安全密钥
export const getAmapSecurityKey = async (
  userId: string
): Promise<{ securityKey: string | null; error?: string }> => { ... }
```

#### 4. 双密钥检查 (PlanDetail.tsx)
```typescript
// 检查是否同时具备两个密钥
const hasWebKey = Boolean(apiKey);
const hasSecurityKey = Boolean(securityKey);
const missingKeys = !hasWebKey || !hasSecurityKey;

if (missingKeys) {
  setMapKeyMissing(true);
  return;
}
```

---

## 常见问题

### Q1: 我的Key是2021年12月2日之前申请的，还需要配置安全密钥吗？
**A**: 建议配置。虽然旧Key可能不强制要求，但为了更好的安全性和未来兼容性，建议同时配置。

### Q2: 只配置了Web Key，没配置安全密钥会怎样？
**A**: 地图将无法加载，页面会显示警告："尚未配置高德地图密钥"。

### Q3: 配置后地图还是无法加载怎么办？
**A**: 请检查：
1. 两个密钥是否都正确配置
2. 浏览器控制台是否有错误信息
3. Web Key是否为 Web端(JS API) 类型
4. 高德开放平台账户是否有欠费或被限制

### Q4: 安全密钥在哪里查看？
**A**: 登录高德开放平台控制台 → 应用管理 → 找到您的应用 → Key列表中点击"查看"

### Q5: 能否使用明文方式配置安全密钥？
**A**: 系统使用Base64编码存储，前端获取后以明文方式传递给高德SDK（通过HTTPS加密传输）。这是官方推荐的"明文方式设置"。生产环境建议使用代理服务器方式。

---

## 文件修改清单

### 后端相关
- ✅ `docs/database-migration-amap-security-key.sql` - 数据库迁移脚本

### 前端服务
- ✅ `frontend/src/services/apiKeyService.ts` - 新增安全密钥存取函数

### 前端页面
- ✅ `frontend/src/pages/PlanDetail.tsx` - 地图加载逻辑支持安全密钥
- ✅ `frontend/src/pages/Settings.tsx` - 设置页面添加安全密钥配置表单

### 文档
- ✅ `docs/amap-key-setup-guide.md` - 本配置指南

---

## 相关链接

- [高德地图 JS API 2.0 概述](https://lbs.amap.com/api/javascript-api-v2/summary)
- [JS API 安全密钥使用](https://lbs.amap.com/api/javascript-api-v2/guide/abc/jscode)
- [高德开放平台控制台](https://console.amap.com/)
- [高德地图示例中心](https://lbs.amap.com/demo/list/js-api-v2)

---

## 联系与支持

如果在配置过程中遇到问题，请：
1. 检查本文档的"常见问题"部分
2. 查看浏览器控制台的错误信息
3. 参考高德官方文档
4. 联系项目管理员
