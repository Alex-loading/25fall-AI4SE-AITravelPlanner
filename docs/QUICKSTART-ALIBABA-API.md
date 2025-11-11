# 快速开始 - API Key 配置

## 🚀 一分钟快速配置

### 第一步：更新数据库

在 Supabase Dashboard 的 SQL Editor 中执行：

```sql
-- 添加 API Key 字段
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS alibaba_bailian_api_key TEXT,
ADD COLUMN IF NOT EXISTS xunfei_api_key TEXT,
ADD COLUMN IF NOT EXISTS amap_api_key TEXT;
```

或者执行完整的 `docs/supabase-setup.sql` 文件。

### 第二步：配置 API Keys

1. 启动应用并登录
2. 进入 **设置** 页面
3. 找到 **🔑 API密钥配置** 部分
4. 分别配置三个平台的 API Key：
   - **🤖 阿里百炼**: 用于 LLM 服务（App Key）
   - **🗣️ 科大讯飞**: 用于语音识别服务
   - **🗺️ 高德地图**: 用于地图和路线规划服务
5. 点击各自的 **💾 保存** 按钮

### 第三步：开始使用

在您的代码中导入并使用：

```typescript
import { generateTravelPlan } from '@/services/alibabaService';

const result = await generateTravelPlan(
  userId,
  '东京',
  5,
  ['美食', '文化']
);

if (result.success) {
  console.log(result.data);
}
```

## 📋 功能清单

### ✅ 已实现
- [x] 三个平台的 API Key 安全存储（Base64编码）
- [x] 用户友好的配置界面
- [x] API Key 状态显示
- [x] 完整的错误处理
- [x] 阿里百炼：旅行计划生成功能和AI对话
- [x] 科大讯飞：语音识别服务
- [x] 高德地图：地图和路线规划服务
- [x] TypeScript 类型定义
- [x] 数据库迁移脚本

### 🎯 核心组件

| 文件 | 功能 |
|------|------|
| `apiKeyService.ts` | 三个平台的 API Key 管理服务 |
| `alibabaService.ts` | 阿里百炼 LLM 调用 |
| `Settings.tsx` | 用户配置界面 |
| `database.types.ts` | 数据库类型定义 |

## 🔧 配置信息

### 阿里百炼（LLM服务）
- **App ID**: `ec0316aff795410fa658573aee909eaa` (已固定)
- **对话助手 App ID**: 请在 `frontend/src/services/apiKeyService.ts` 中的 `ALIBABA_BAILIAN_CONFIG.CHAT_APP_ID` 填写
- **需要配置**: App Key
- **用途**: 生成旅行计划、AI对话助手

### 科大讯飞（语音识别）
- **需要配置**: API Key
- **用途**: 语音转文字功能

### 高德地图（地图服务）
- **需要配置**: API Key
- **用途**: 地图展示、路线规划、地点搜索

**存储位置**: 
- `profiles.alibaba_bailian_api_key`
- `profiles.xunfei_api_key`
- `profiles.amap_api_key`

**加密方式**: Base64 编码

## 📖 详细文档

- **配置指南**: [alibaba-bailian-setup.md](./alibaba-bailian-setup.md)
- **功能说明**: [alibaba-api-key-feature.md](./alibaba-api-key-feature.md)
- **代码示例**: `frontend/src/examples/alibabaServiceExample.ts`

## 🆘 常见问题

### Q: 如何获取各平台的 API Key？
A: 
- **阿里百炼**: 访问 [阿里百炼平台](https://www.aliyun.com/product/bailian)
- **科大讯飞**: 访问 [讯飞开放平台](https://www.xfyun.cn/)
- **高德地图**: 访问 [高德开放平台](https://lbs.amap.com/)

### Q: 必须配置所有三个 API Key 吗？
A: 不是。您可以根据需要的功能选择性配置：
- 只需要 LLM 功能 → 只配置阿里百炼
- 需要语音识别 → 配置科大讯飞
- 需要地图服务 → 配置高德地图

### Q: API Key 保存失败？
A: 检查以下几点：
1. 是否已登录
2. 数据库是否已添加相应字段
3. 网络连接是否正常
4. API Key 格式是否正确（至少10个字符）

### Q: 如何测试配置是否成功？
A: 配置后，Settings 页面会显示各平台的 "✅ 已配置" 状态。

### Q: 安全性如何保证？
A: 
- API Key 使用 Base64 编码存储
- Supabase RLS 策略保护数据
- 前端使用密码输入框隐藏内容

## 🔐 安全提示

⚠️ **重要**: 
- 不要将任何 API Key 提交到版本控制系统
- 不要在客户端代码中硬编码 API Key
- 定期更换 API Key
- 注意监控各平台的 API 使用量和费用
- 每个平台的 API Key 都是独立的，互不影响

## 💡 使用提示

1. **首次使用**: 根据需要的功能配置相应的 API Key
2. **更新 Key**: 重新输入并保存即可更新
3. **错误处理**: 所有 API 调用都返回 `{ success, data?, error? }` 格式
4. **异步调用**: 所有函数都是异步的，需要使用 `await` 或 `.then()`
5. **分开配置**: 三个平台的 API Key 独立配置，互不干扰

## 🎉 下一步

配置完成后，您可以：
- ✨ 使用阿里百炼生成智能旅行计划
- 🗣️ 使用科大讯飞实现语音输入功能
- 🗺️ 使用高德地图显示路线和景点
- 💬 添加 AI 聊天助手
- 📊 实现智能推荐系统

---

**更新时间**: 2025-11-04  
**版本**: v1.0.0
