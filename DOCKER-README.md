# Docker 部署说明

## 🎯 简介

本项目可以打包成 Docker 镜像进行部署。**只需要配置 Supabase**，其他 API Key 由用户在应用内输入。

## 📑 快速导航

- **🆕 [从 tar 文件部署](./docs/FROM-TAR-DEPLOYMENT.md)** - 适合获得了镜像文件的用户
- **🔨 [开发者构建指南](#-快速部署)** - 适合从源码构建的开发者
- **📦 [准备分发包](#-镜像打包与分享开发者使用)** - 适合需要分发镜像的开发者
- **❓ [常见问题](#-常见问题)** - 查看问题排查方案

## � 从 Docker 镜像 tar 文件部署

如果您获得了 Docker 镜像的 tar 文件，请按以下步骤操作：

### 1. 准备工作

确保您的系统已安装：
- **Docker Desktop** (Windows/Mac) 或 **Docker Engine** (Linux)
- 版本要求：Docker 20.10 或更高

### 2. 导入 Docker 镜像

```powershell
# Windows PowerShell
docker load -i ai-travel-planner.tar

# Linux/Mac
docker load -i ai-travel-planner.tar
```

导入成功后，您应该看到类似输出：
```
Loaded image: ai-travel-planner:latest
```

验证镜像已导入：
```powershell
docker images | Select-String "ai-travel-planner"
# 或在 Linux/Mac: docker images | grep ai-travel-planner
```

### 3. 配置 Supabase

#### 3.1 创建配置文件

在项目目录下创建 `.env` 文件：

```powershell
# Windows
New-Item -ItemType File -Path .env -Force
notepad .env

# Linux/Mac
touch .env
nano .env
```

#### 3.2 填写 Supabase 配置

在 `.env` 文件中添加以下内容：

```env
# Supabase 配置（必需）
VITE_SUPABASE_URL=https://你的项目ID.supabase.co
VITE_SUPABASE_ANON_KEY=你的Supabase匿名密钥
```

#### 3.3 获取 Supabase 配置信息

1. 访问 [Supabase Dashboard](https://app.supabase.com/)
2. 选择或创建您的项目
3. 进入 **Settings** → **API**
4. 复制以下信息：
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public** key → `VITE_SUPABASE_ANON_KEY`

#### 3.4 配置数据库表（首次使用必需）

在 Supabase Dashboard 的 SQL Editor 中执行以下 SQL：

```sql
-- 启用 UUID 扩展
create extension if not exists "uuid-ossp";

-- 创建用户配置表
create table if not exists user_settings (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade,
  alibaba_api_key text,
  xunfei_app_id text,
  xunfei_api_secret text,
  xunfei_api_key text,
  amap_key text,
  amap_security_key text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id)
);

-- 创建旅行计划表
create table if not exists travel_plans (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  destination text not null,
  start_date date not null,
  end_date date not null,
  budget numeric,
  plan_data jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 启用行级安全策略
alter table user_settings enable row level security;
alter table travel_plans enable row level security;

-- 用户只能访问自己的设置
create policy "Users can view their own settings"
  on user_settings for select
  using (auth.uid() = user_id);

create policy "Users can insert their own settings"
  on user_settings for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own settings"
  on user_settings for update
  using (auth.uid() = user_id);

-- 用户只能访问自己的旅行计划
create policy "Users can view their own plans"
  on travel_plans for select
  using (auth.uid() = user_id);

create policy "Users can insert their own plans"
  on travel_plans for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own plans"
  on travel_plans for update
  using (auth.uid() = user_id);

create policy "Users can delete their own plans"
  on travel_plans for delete
  using (auth.uid() = user_id);
```

更多 SQL 脚本详见：`docs/supabase-setup.sql`

### 4. 准备 docker-compose.yml

创建 `docker-compose.yml` 文件（如果没有）：

```yaml
version: '3.8'

services:
  app:
    image: ai-travel-planner:latest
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

### 5. 启动应用

```powershell
# 启动容器
docker-compose up -d

# 查看启动日志
docker-compose logs -f

# 检查运行状态
docker-compose ps
```

### 6. 访问应用

打开浏览器访问：**http://localhost:8080**

如果需要修改端口，编辑 `docker-compose.yml` 中的 `"8080:80"` 为 `"你的端口:80"`

### 7. 验证部署

1. 访问应用首页，应该能看到登录界面
2. 注册一个新账号，测试用户认证功能
3. 登录后进入"设置"页面，输入 API Keys
4. 创建一个测试旅行计划，验证功能正常

## 🔑 需要配置的内容

### ✅ 必须配置（部署时）
- **Supabase URL**: 用于用户认证和数据存储
- **Supabase Anon Key**: Supabase 匿名访问密钥

### ❌ 不需要配置（用户输入）
- **阿里巴巴 API Key**: 用户在"设置"页面输入
- **科大讯飞密钥**: 用户在"设置"页面输入
- **高德地图密钥**: 用户在"设置"页面输入

## 🚀 快速部署

### Windows 用户

```powershell
# 1. 配置 Supabase
Copy-Item .env.example .env
# 编辑 .env 文件，填入 Supabase URL 和 Key

# 2. 一键部署（使用脚本）
.\deploy.ps1

# 或者手动部署
docker-compose up -d --build

# 3. 访问应用
# http://localhost:8080
```

### Linux/Mac 用户

```bash
# 1. 配置 Supabase
cp .env.example .env
# 编辑 .env 文件，填入 Supabase URL 和 Key

# 2. 一键部署（使用脚本）
chmod +x deploy.sh
./deploy.sh

# 或者手动部署
docker-compose up -d --build

# 3. 访问应用
# http://localhost:8080
```

## 📝 .env 文件示例

```env
# Supabase 配置（必需）
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# 注意：阿里和讯飞的 key 不需要在这里配置
# 用户会在应用的"设置"页面中输入
```

## 🛠️ 常用命令

```powershell
# 查看状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down

# 重启服务
docker-compose restart

# 重新构建
docker-compose up -d --build
```

## 💾 镜像导出与分享

```powershell
# Windows PowerShell
docker save -o ai-travel-planner.tar ai-travel-planner:latest

# Linux/Mac
docker save -o ai-travel-planner.tar ai-travel-planner:latest

# 查看文件大小
# Windows
Get-Item ai-travel-planner.tar | Select-Object Name, Length
# Linux/Mac
ls -lh ai-travel-planner.tar
```

### 压缩镜像（可选）

为了方便传输，可以压缩 tar 文件：

```powershell
# Windows (需要 7-Zip 或 WinRAR)
# 使用 7-Zip
7z a ai-travel-planner.tar.gz ai-travel-planner.tar

# Linux/Mac
gzip ai-travel-planner.tar
# 解压时使用: gunzip ai-travel-planner.tar.gz
```

### 分享注意事项

1. **不要包含敏感信息**：确保镜像中不包含实际的 API Keys
2. **提供配置模板**：同时提供 `.env.example` 文件
3. **包含说明文档**：提供本 README 和 docker-compose.yml
4. **校验完整性**：建议计算文件 SHA256 哈希值

```powershell
# Windows
Get-FileHash ai-travel-planner.tar -Algorithm SHA256

# Linux/Mac
shasum -a 256 ai-travel-planner.tar
```

## 🌐 使用流程

1. **管理员**: 配置 Supabase，构建并部署 Docker 镜像
2. **用户**: 访问应用，注册账号
3. **用户**: 在"设置"页面输入自己的阿里巴巴和科大讯飞 API Key
4. **用户**: 开始使用智能旅行规划功能

## 📚 详细文档

- **[从 tar 文件部署完整指南](./docs/FROM-TAR-DEPLOYMENT.md)** ⭐ 推荐新用户阅读
- [Docker 部署完整指南](./docs/DOCKER-DEPLOYMENT-GUIDE.md)
- [Docker 快速启动](./docs/DOCKER-QUICKSTART.md)
- [Supabase 配置指南](./docs/supabase-quick-check.md)
- [API Keys 申请指南](./docs/API-KEY-GUIDE.md)

## ❓ 常见问题

### Q: 为什么只配置 Supabase？
A: 阿里巴巴和科大讯飞的 API Key 由每个用户自己申请并输入，更安全且避免密钥泄露。

### Q: 用户输入的 Key 存储在哪里？
A: 存储在浏览器的 LocalStorage 中，只在用户本地保存。

### Q: 如何更换 Supabase 配置？
A: 修改 `.env` 文件后，重新启动容器：`docker-compose down && docker-compose up -d`

### Q: 如何修改访问端口？
A: 编辑 `docker-compose.yml`，将 `"8080:80"` 改为 `"你的端口:80"`

## 🔒 安全建议

- ✅ 不要将 `.env` 文件提交到代码仓库
- ✅ 生产环境使用 HTTPS
- ✅ 定期更新 Docker 镜像
- ✅ 配置好 Supabase 的访问策略
- ✅ 让用户使用自己的 API Key（已实现）

---

**需要帮助？** 查看 [完整部署指南](./docs/DOCKER-DEPLOYMENT-GUIDE.md) 或联系开发团队。
