# API Key 配置完整指南

本文档提供旅游助手项目中所有 API Key 的配置说明。

## 📋 支持的平台

本项目集成了三个第三方平台的服务：

| 平台 | 用途 | 必需性 |
|------|------|--------|
| 🤖 阿里百炼 | LLM服务（智能旅行规划、AI对话） | 核心功能 |
| 🗣️ 科大讯飞 | 语音识别（语音转文字） | 可选功能 |
| 🗺️ 高德地图 | 地图服务（地图展示、路线规划） | 可选功能 |

---

## 🤖 阿里百炼配置

### 平台信息
- **官网**: https://www.aliyun.com/product/bailian
- **控制台**: https://bailian.console.aliyun.com/
- **App ID**: `ec0316aff795410fa658573aee909eaa` (已固定配置)
- **需要配置**: App Key

### 获取步骤
1. 登录阿里云账号
2. 进入百炼控制台
3. 找到您的应用
4. 复制 **App Key**

### 功能说明
- ✅ 智能旅行计划生成
- ✅ AI 对话助手
- ✅ 个性化推荐
- ✅ 智能问答

### 使用示例
```typescript
import { generateTravelPlan } from '@/services/alibabaService';

const result = await generateTravelPlan(
  userId,
  '东京',
  5,
  ['美食', '文化']
);
```

---

## 🗣️ 科大讯飞配置

### 平台信息
- **官网**: https://www.xfyun.cn/
- **控制台**: https://console.xfyun.cn/
- **需要配置**: API Key

### 获取步骤
1. 注册/登录讯飞开放平台
2. 创建应用
3. 选择"语音听写"服务
4. 获取 **API Key**

### 功能说明
- ✅ 语音转文字
- ✅ 实时语音识别
- ✅ 语音输入旅行需求
- ✅ 语音搜索景点

### 应用场景
- 语音输入目的地
- 语音记录旅行笔记
- 语音搜索功能
- 无障碍访问

---

## 🗺️ 高德地图配置

### 平台信息
- **官网**: https://lbs.amap.com/
- **控制台**: https://console.amap.com/
- **需要配置**: API Key (Web服务 Key)

### 获取步骤
1. 注册/登录高德开放平台
2. 进入应用管理
3. 创建新应用
4. 添加 Key，选择 **Web服务**
5. 复制生成的 **Key**

### 功能说明
- ✅ 地图展示
- ✅ 路线规划
- ✅ 地点搜索
- ✅ POI（兴趣点）查询
- ✅ 地理编码

### 应用场景
- 旅行路线规划
- 景点位置展示
- 周边景点搜索
- 交通路线查询
- 距离计算

---

## 💾 配置流程

### 1. 数据库准备

在 Supabase SQL Editor 中执行：

```sql
-- 添加 API Key 字段
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS alibaba_bailian_api_key TEXT,
ADD COLUMN IF NOT EXISTS xunfei_api_key TEXT,
ADD COLUMN IF NOT EXISTS amap_api_key TEXT;
```

### 2. 前端配置

1. 启动应用并登录
2. 进入 **设置** 页面
3. 滚动到 **🔑 API密钥配置** 部分
4. 分别输入各平台的 API Key
5. 点击对应的保存按钮

### 3. 验证配置

配置成功后会看到：
- ✅ 成功提示消息
- 状态从 "❌ 未配置" 变为 "✅ 已配置"

---

## 🔐 安全说明

### 存储方式
- **编码**: Base64 编码存储
- **权限**: Supabase RLS 策略保护
- **隔离**: 每个用户只能访问自己的 API Key

### 安全建议
1. ✅ 不要分享 API Key
2. ✅ 定期更换 Key
3. ✅ 监控使用量
4. ✅ 设置使用限额
5. ❌ 不要提交到 Git
6. ❌ 不要硬编码在代码中

### 生产环境建议
- 使用更强的加密算法（如 AES-256）
- 实现 API Key 轮换机制
- 添加使用量监控和告警
- 设置费用预算和限制

---

## 📊 功能对照表

| 功能 | 阿里百炼 | 科大讯飞 | 高德地图 |
|------|---------|---------|---------|
| 旅行计划生成 | ✅ | ❌ | ❌ |
| AI 对话 | ✅ | ❌ | ❌ |
| 语音识别 | ❌ | ✅ | ❌ |
| 地图展示 | ❌ | ❌ | ✅ |
| 路线规划 | ❌ | ❌ | ✅ |
| 地点搜索 | ❌ | ❌ | ✅ |

---

## 🛠️ 技术实现

### 服务层架构

```
用户设置页面 (Settings.tsx)
    ↓
API Key 服务 (apiKeyService.ts)
    ↓
Supabase 数据库 (profiles表)
    ↓
各平台服务层
    ├─ 阿里百炼服务 (alibabaService.ts)
    ├─ 科大讯飞服务 (待实现)
    └─ 高德地图服务 (待实现)
    ↓
第三方 API
```

### API Key 管理函数

**阿里百炼**:
- `saveAlibabaBailianApiKey(userId, apiKey)`
- `getAlibabaBailianApiKey(userId)`

**科大讯飞**:
- `saveXunfeiApiKey(userId, apiKey)`
- `getXunfeiApiKey(userId)`

**高德地图**:
- `saveAmapApiKey(userId, apiKey)`
- `getAmapApiKey(userId)`

---

## 💰 费用说明

### 阿里百炼
- 有免费额度
- 按 Token 计费
- 建议设置预算

### 科大讯飞
- 新用户有免费额度
- 按调用次数计费
- 提供开发者优惠

### 高德地图
- 个人开发者免费额度充足
- 日调用量有限制
- 超出需付费

> ⚠️ 请在各平台控制台查看最新的定价信息

---

## 🔍 故障排查

### API Key 保存失败

**可能原因**:
1. 未登录
2. 数据库字段未创建
3. 网络连接问题
4. Key 格式不正确

**解决方案**:
1. 确认已登录
2. 执行 SQL 脚本创建字段
3. 检查网络连接
4. 确认 Key 至少10个字符

### API 调用失败

**可能原因**:
1. API Key 未配置
2. API Key 无效或过期
3. 超出使用限额
4. 网络问题

**解决方案**:
1. 在设置页面配置 Key
2. 检查 Key 是否正确
3. 查看平台控制台使用情况
4. 检查网络连接和防火墙

---

## 📚 相关文档

- [快速开始指南](./QUICKSTART-ALIBABA-API.md)
- [阿里百炼详细配置](./alibaba-bailian-setup.md)
- [功能说明文档](./alibaba-api-key-feature.md)
- [代码示例](../frontend/src/examples/alibabaServiceExample.ts)

---

## 🔄 更新日志

### v1.0.0 (2025-11-04)
- ✅ 实现阿里百炼 API Key 配置
- ✅ 实现科大讯飞 API Key 配置
- ✅ 实现高德地图 API Key 配置
- ✅ 统一的配置界面
- ✅ 完整的文档

---

**维护**: 项目开发团队  
**更新**: 2025-11-04
