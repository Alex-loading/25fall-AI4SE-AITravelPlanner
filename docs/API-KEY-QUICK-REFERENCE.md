# API Key 配置快速参考

## 🚀 一键配置命令

### 数据库迁移（Supabase SQL Editor）
```sql
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS alibaba_bailian_api_key TEXT,
ADD COLUMN IF NOT EXISTS xunfei_api_key TEXT,
ADD COLUMN IF NOT EXISTS amap_api_key TEXT;
```

---

## 📍 平台链接快速访问

| 平台 | 控制台链接 | 用途 |
|------|-----------|------|
| 🤖 阿里百炼 | https://bailian.console.aliyun.com/ | LLM服务 |
| 🗣️ 科大讯飞 | https://console.xfyun.cn/ | 语音识别 |
| 🗺️ 高德地图 | https://console.amap.com/ | 地图服务 |

---

## 💾 API Key 保存/读取函数

### 阿里百炼
```typescript
import { saveAlibabaBailianApiKey, getAlibabaBailianApiKey } from '@/services/apiKeyService';

// 保存
await saveAlibabaBailianApiKey(userId, 'your-api-key');

// 读取
const { apiKey } = await getAlibabaBailianApiKey(userId);
```

### 科大讯飞
```typescript
import { saveXunfeiApiKey, getXunfeiApiKey } from '@/services/apiKeyService';

// 保存
await saveXunfeiApiKey(userId, 'your-api-key');

// 读取
const { apiKey } = await getXunfeiApiKey(userId);
```

### 高德地图
```typescript
import { saveAmapApiKey, getAmapApiKey } from '@/services/apiKeyService';

// 保存
await saveAmapApiKey(userId, 'your-api-key');

// 读取
const { apiKey } = await getAmapApiKey(userId);
```

---

## 🎯 调用示例

### 生成旅行计划（阿里百炼）
```typescript
import { generateTravelPlan } from '@/services/alibabaService';

const result = await generateTravelPlan(
  userId,
  '东京',     // 目的地
  5,          // 天数
  ['美食', '文化', '动漫']  // 偏好
);

if (result.success) {
  console.log(result.data);  // 旅行计划内容
}
```

### AI 对话（阿里百炼）
```typescript
import { chatWithAssistant } from '@/services/alibabaService';

const result = await chatWithAssistant(
  userId,
  '去日本旅游需要准备什么？'
);

if (result.success) {
  console.log(result.data);  // AI回答
}
```

---

## 📊 数据库字段

```typescript
// profiles 表
{
  id: UUID,
  username: string,
  phone: string,
  travel_themes: string[],
  travel_pace: string,
  
  // API Keys
  alibaba_bailian_api_key: string,  // 阿里百炼
  xunfei_api_key: string,           // 科大讯飞
  amap_api_key: string,             // 高德地图
}
```

---

## ⚙️ 配置位置

**前端路径**: `/#/settings`  
**配置区域**: 滚动到 "🔑 API密钥配置"  

---

## 🔍 状态检查

```typescript
import { getAlibabaBailianApiKey, getXunfeiApiKey, getAmapApiKey } from '@/services/apiKeyService';

// 检查所有API Key状态
const checkApiKeys = async (userId: string) => {
  const alibaba = await getAlibabaBailianApiKey(userId);
  const xunfei = await getXunfeiApiKey(userId);
  const amap = await getAmapApiKey(userId);
  
  return {
    alibaba: !!alibaba.apiKey,  // true/false
    xunfei: !!xunfei.apiKey,
    amap: !!amap.apiKey
  };
};
```

---

## ⚠️ 常见错误处理

### 未配置 API Key
```typescript
if (result.error?.includes('未配置API Key')) {
  // 引导用户去设置页面
  window.location.href = '/#/settings';
}
```

### API Key 无效
```typescript
if (result.error?.includes('401')) {
  message.error('API Key 无效，请检查配置');
}
```

---

## 📚 完整文档

- **完整指南**: `docs/API-KEY-GUIDE.md`
- **快速开始**: `docs/QUICKSTART-ALIBABA-API.md`
- **更新总结**: `docs/UPDATE-SUMMARY.md`

---

**最后更新**: 2025-11-04
