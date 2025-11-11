# 🌍 AI 智能旅行规划助手

一个基于 AI 的智能旅行规划系统，帮助用户轻松规划旅行路线、管理预算和记录行程。

## ✨ 主要功能

- 🤖 **AI 智能规划**: 基于阿里云 API 的智能行程推荐
- 🗺️ **地图集成**: 集成高德地图，可视化行程路线
- 🎤 **语音输入**: 支持讯飞语音识别，便捷输入
- 💰 **预算管理**: 实时记账与费用分析
- 📊 **数据分析**: 行程总结与统计报表
- 🔐 **用户系统**: 基于 Supabase 的安全认证

【仓库地址】
【功能演示视频】：https://meeting.tencent.com/crm/2jBJevJV01

## 🚀 快速开始

### 步骤 1：准备文件

创建项目文件夹并准备必要文件：

```powershell
# Windows PowerShell
mkdir ai-travel-planner-deploy
cd ai-travel-planner-deploy

# 将 ai-travel-planner.tar 文件移动到此目录
```

```bash
# Linux/Mac
mkdir ai-travel-planner-deploy
cd ai-travel-planner-deploy

# 将 ai-travel-planner.tar 文件移动到此目录
```

### 步骤 2：导入 Docker 镜像

```powershell
# 导入镜像（所有平台通用）
docker load -i ai-travel-planner.tar

# 验证导入成功
docker images
```

您应该看到类似输出：
```
REPOSITORY           TAG       IMAGE ID       CREATED        SIZE
ai-travel-planner    latest    abc123def456   2 hours ago    500MB
```

### 步骤 3：创建配置文件

在项目目录创建 `.env` 文件：

```powershell
# Windows PowerShell
New-Item -ItemType File -Path .env
notepad .env
```

```bash
# Linux/Mac
touch .env
nano .env
```

在文件中添加您的 Supabase 配置：

```env
# Supabase 配置（必需 - 用于用户认证和数据存储）
VITE_SUPABASE_URL=https://rizmrfanmfpqdmhyexrs.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJpem1yZmFubWZwcWRtaHlleHJzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxODE0OTMsImV4cCI6MjA3Nzc1NzQ5M30.7Rm-zPi8FvMSmzUprVvI7Y1XVVyHIszrV21wfOEb4Rw
```

保存并关闭文件。

### 步骤 4：创建 Docker Compose 文件

在同一目录创建 `docker-compose.yml` 文件：

```yaml
version: '3.8'

services:
  app:
    image: 25fall-ai4se-aitravelplanner-ai-travel-planner:latest
    container_name: ai-travel-planner
    ports:
      - "8080:80"
    environment:
      - VITE_SUPABASE_URL=${VITE_SUPABASE_URL}
      - VITE_SUPABASE_ANON_KEY=${VITE_SUPABASE_ANON_KEY}
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:80"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
```

### 步骤 5：启动应用

```powershell
# 启动容器
docker-compose up -d

# 查看启动日志
docker-compose logs -f
```

等待容器启动完成（约 10-30 秒）。

### 步骤 6：访问应用

打开浏览器，访问：**http://localhost:8080**


## 🔑 API 密钥配置

项目需要以下 API 密钥：

### 1. Supabase（必需）
- 登录 [Supabase](https://app.supabase.com/)
- 创建项目
- 获取 `URL` 和 `anon public` key
- 📖 参考: [Supabase 设置指南](./docs/supabase-setup.sql)

### 2. 阿里云百炼（AI 功能）
- 登录 [阿里云百炼](https://www.aliyun.com/product/bailian)
- 创建应用获取 API Key
- **Docker 部署**: 用户在应用内输入
- **本地开发**: 配置在 `.env.local`
- 📖 参考: [阿里云 API 配置](./docs/alibaba-bailian-setup.md)

### 3. 讯飞语音（语音功能）
- 注册 [讯飞开放平台](https://www.xfyun.cn/)
- 创建应用获取 App ID、API Key 和 API Secret
- **Docker 部署**: 用户在应用内输入
- **本地开发**: 配置在 `.env.local`
- 📖 参考: [语音识别配置](./docs/VOICE-RECOGNITION-README.md)
