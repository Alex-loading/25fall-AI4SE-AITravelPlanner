# 阿里百炼 API Key 配置指南

## 概述

本项目已集成阿里百炼平台的大语言模型服务，用于生成智能旅行计划和提供AI助手功能。

## 平台信息

- **平台名称**: 阿里百炼
- **App ID**: `ec0316aff795410fa658573aee909eaa` (已固定配置)
- **对话助手 App ID**: 请在 `frontend/src/services/apiKeyService.ts` 的 `ALIBABA_BAILIAN_CONFIG.CHAT_APP_ID` 中填写
- **需要配置**: App Key (API Key)

## 配置步骤

### 1. 获取 API Key

1. 访问 [阿里百炼平台](https://www.aliyun.com/product/bailian)
2. 登录您的阿里云账号
3. 进入控制台，找到对应的应用
4. 复制您的 **App Key**

### 2. 创建对话助手应用（新）

1. 在百炼控制台中点击 **创建应用**，选择「通用对话」或等效模版
2. 勾选需要的模型（推荐与旅行计划一致的 Qwen 系列）
3. 在应用详情页复制 **App ID**，填入 `frontend/src/services/apiKeyService.ts` 中的 `ALIBABA_BAILIAN_CONFIG.CHAT_APP_ID`
4. 如需隔离环境，可创建测试与生产两个应用，并在对应分支调整 App ID

### 3. 在系统中配置 API Key

1. 登录旅游助手系统
2. 进入 **设置** 页面
3. 找到 **API密钥配置** 部分
4. 在 "阿里百炼 API Key (App Key)" 输入框中输入您的 App Key
5. 点击 **保存API Key** 按钮

### 4. 验证配置

配置成功后，您会看到：
- ✅ 成功提示消息
- API状态显示为 "✅ 已配置"

## 数据库更新

如果您的数据库中还没有 `alibaba_bailian_api_key` 字段，请执行以下SQL脚本：

```sql
-- 添加阿里百炼 API Key 字段
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS alibaba_bailian_api_key TEXT;
```

或者直接在 Supabase Dashboard 的 SQL Editor 中执行完整的 `docs/supabase-setup.sql` 脚本。

## 功能说明

### API Key 服务 (`apiKeyService.ts`)

提供以下功能：
- `saveAlibabaBailianApiKey()` - 保存API Key（使用Base64编码）
- `getAlibabaBailianApiKey()` - 获取API Key
- `validateApiKey()` - 验证API Key格式
- `ALIBABA_BAILIAN_CONFIG` - 平台配置常量

### 阿里百炼服务 (`alibabaService.ts`)

提供以下API调用功能：
- `callAlibabaBailianAPI()` - 通用LLM API调用
- `generateTravelPlan()` - 生成旅行计划
- `chatWithAssistant()` - AI对话助手（使用 `CHAT_APP_ID` 配置的新应用）

### 使用示例

```typescript
import { generateTravelPlan } from '@/services/alibabaService';

// 生成旅行计划
const result = await generateTravelPlan(
  userId,
  '东京',
  5,
  ['美食', '文化', '动漫']
);

if (result.success) {
  console.log('旅行计划:', result.data);
} else {
  console.error('生成失败:', result.error);
}
```

## 安全说明

- API Key 在存储时会进行 Base64 编码（建议生产环境使用更强的加密方式）
- API Key 存储在用户的 profile 记录中
- 只有用户本人可以访问和更新自己的 API Key（通过 RLS 策略保护）
- 前端使用 `Input.Password` 组件，输入时会隐藏内容

## 注意事项

1. **API Key 安全**: 请妥善保管您的 API Key，不要分享给他人
2. **使用限制**: 请遵守阿里百炼平台的使用条款和限额
3. **费用**: 使用阿里百炼服务可能产生费用，请注意您的账户余额
4. **更新 Key**: 如需更换 API Key，重新在设置页面输入新的 Key 并保存即可

## 故障排查

### API Key 保存失败
- 检查网络连接
- 确认已登录
- 查看浏览器控制台的错误信息

### API 调用失败
- 确认 API Key 已正确配置
- 检查 API Key 是否有效
- 确认阿里百炼服务状态正常
- 查看控制台的详细错误信息

## 技术架构

```
用户设置页面 (Settings.tsx)
    ↓
API Key 服务 (apiKeyService.ts)
    ↓
Supabase 数据库 (profiles.alibaba_bailian_api_key)
    ↓
阿里百炼服务 (alibabaService.ts)
    ↓
阿里百炼 API (https://dashscope.aliyuncs.com)
```

## 更新日志

- **2025-11-04**: 初始版本，实现基础的 API Key 配置和调用功能
