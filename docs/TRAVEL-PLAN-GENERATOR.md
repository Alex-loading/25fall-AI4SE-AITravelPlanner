# 旅行方案生成功能说明

## 功能概述

本项目已实现完整的旅行方案生成功能，包括：

1. **百炼 API 集成**：使用阿里百炼大模型生成结构化的旅行计划
2. **数据结构映射**：将 AI 生成的 JSON 映射为类型安全的数据结构
3. **行程详情展示**：提供丰富的行程详情页面，展示完整的旅行计划

## 技术实现

### 1. 数据类型定义

文件：`frontend/src/types/travelPlan.types.ts`

定义了完整的旅行计划数据结构，包括：
- `TripPlan`：完整的旅行计划
- `MetaInfo`：行程元信息（目的地、天数、预算等）
- `DailyItinerary`：每日行程
- `ItineraryNode`：行程节点（交通、美食、住宿、景点）
- 各类详情接口（`TransportationDetail`、`FoodDetail`、`AccommodationDetail`、`AttractionDetail`）

### 2. API 服务

文件：`frontend/src/services/alibabaService.ts`

#### 主要功能：

**`generateStructuredTravelPlan(userId, formData)`**

生成结构化的旅行方案。

参数：
- `userId`: 用户 ID
- `formData`: 包含目的地、天数、预算、人数等信息

返回：
```typescript
{
  success: boolean;
  data?: TripPlanResponse;  // 完整的旅行计划数据
  error?: string;
}
```

特点：
- 使用 `qwen-plus` 模型以获得更好的 JSON 输出
- 包含详细的 System Prompt，确保输出格式正确
- 自动清理可能的 Markdown 代码块标记
- 验证数据结构完整性

### 3. 创建行程页面

文件：`frontend/src/pages/CreatePlan.tsx`

#### 主要功能：

1. **语音输入**：
   - 通过科大讯飞语音识别录入需求
   - 自动解析语音文本并填充表单
   - 支持编辑识别结果

2. **表单输入**：
   - 目的地
   - 出行日期
   - 出行天数
   - 旅行预算
   - 同行人数
   - 补充信息（偏好）

3. **方案生成**：
   - 调用百炼 API 生成旅行计划
   - 显示加载状态
   - 错误处理
   - 自动保存到数据库
   - 跳转到详情页

#### 关键流程：

```typescript
// 1. 表单提交
handleFormSubmit(values) {
  // 2. 构建请求数据
  const formData: CreatePlanFormData = { ... }
  
  // 3. 调用 API 生成计划
  const result = await generateStructuredTravelPlan(userId, formData)
  
  // 4. 保存到数据库
  const savedPlan = await saveTravelPlan(result.data)
  
  // 5. 跳转到详情页
  navigate(`/itinerary/${savedPlan.id}`)
}
```

### 4. 行程详情页面

文件：`frontend/src/pages/PlanDetail.tsx`

#### 展示内容：

1. **行程概览**：
   - 目的地、日期、天数
   - 预算总览和分配
   - 旅行偏好标签

2. **每日行程**（时间轴展示）：
   - 🚗 交通：路线、方式、费用
   - 🍽️ 美食：餐厅、菜系、推荐菜品
   - 🏨 住宿：酒店、房型、设施
   - 🎫 景点：门票、开放时间、亮点

3. **每日汇总**：
   - 住宿、餐饮、交通、门票费用
   - 步行距离
   - 温馨提示

4. **行程总结**：
   - 总花费、剩余预算
   - 景点数量、总里程
   - 特别提示

#### 关键特性：

- 使用 Ant Design Timeline 组件展示时间线
- 每个节点都有高德地图链接
- 颜色编码区分不同类型节点
- 详细的费用统计

### 5. 数据持久化

使用 Supabase 存储旅行计划：

```typescript
// travel_plans 表结构
{
  id: string;
  user_id: string;
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  plan_data: Json;  // 完整的 TripPlanResponse
  created_at: string;
}
```

## 使用流程

### 1. 配置 API Key

在设置页面配置阿里百炼 API Key。

### 2. 创建行程

方式一：语音输入
1. 点击麦克风按钮
2. 说出旅行需求（例如："我想去日本，5天，预算1万元，喜欢美食和动漫"）
3. 点击"智能填充表单"
4. 检查并补充信息
5. 点击"开始规划"

方式二：表单输入
1. 填写目的地、日期、天数等信息
2. 点击"开始规划"

### 3. 等待生成

系统会：
1. 调用百炼 API 生成旅行计划
2. 解析并验证 JSON 数据
3. 保存到数据库
4. 自动跳转到详情页

### 4. 查看详情

在详情页可以：
- 查看完整的行程安排
- 点击地图链接查看位置
- 查看费用统计
- 导出或分享行程（待实现）

## 数据示例

参考 `docs/输出示例.json`，包含：
- 完整的 5 天丽江行程
- 每天 4-6 个节点
- 详细的地址、坐标、费用信息
- 高德地图链接

## API Prompt 设计

System Prompt 要求：
1. 严格 JSON 格式输出
2. 包含准确的地理坐标
3. 合理的预算分配
4. 符合实际的时间安排
5. 真实可查的地址和信息

User Prompt 包含：
- 目的地
- 出发日期
- 天数
- 预算
- 人数
- 用户偏好

## 错误处理

1. **API 调用失败**：显示错误信息，可重试
2. **JSON 解析失败**：自动清理 Markdown 标记，记录原始响应
3. **数据验证失败**：检查必需字段是否存在
4. **数据库错误**：捕获并显示错误信息

## 性能优化

1. 使用 `qwen-plus` 模型平衡速度和质量
2. 合理的 token 限制（2000）
3. 异步加载，显示加载状态
4. 错误重试机制

## 后续优化方向

1. ✅ 完成基础功能
2. 🔄 添加导出功能（PDF、图片）
3. 🔄 添加分享功能
4. 🔄 支持行程编辑
5. 🔄 集成高德地图可视化
6. 🔄 添加天气信息
7. 🔄 支持多语言

## 注意事项

1. **API Key 安全**：确保在设置中正确配置 API Key
2. **成本控制**：每次生成会消耗一定的 tokens
3. **数据准确性**：AI 生成的地址和坐标可能需要人工验证
4. **网络要求**：需要稳定的网络连接

## 故障排查

### 问题：生成失败
- 检查 API Key 是否正确配置
- 检查网络连接
- 查看浏览器控制台的错误信息

### 问题：JSON 解析失败
- 查看控制台输出的原始响应
- 可能需要调整 System Prompt
- 尝试使用不同的模型参数

### 问题：数据不完整
- 检查输出示例的数据结构
- 验证 API 返回的数据格式
- 调整 Prompt 要求更详细的输出

## 开发者文档

### 添加新的节点类型

1. 在 `travelPlan.types.ts` 中定义新的 Detail 接口
2. 更新 `NodeType` 联合类型
3. 在 `PlanDetail.tsx` 中添加渲染逻辑
4. 更新 System Prompt 说明新的节点类型

### 修改数据结构

1. 更新 `travelPlan.types.ts`
2. 更新 `database.types.ts`（如需要）
3. 更新 API Prompt
4. 更新 PlanDetail 组件的渲染逻辑

### 测试

建议测试场景：
- 不同的目的地（国内、国外）
- 不同的天数（1-30天）
- 不同的预算范围
- 不同的人数和偏好
- 语音输入 vs 表单输入
