# Docker 部署指南

本指南介绍如何将 AI Travel Planner 项目打包为 Docker 镜像并部署。

## 📋 前置要求

- Docker 已安装（版本 20.10+）
- Docker Compose 已安装（版本 1.29+）
- 已有 Supabase 项目和相关 API 密钥

## 🏗️ 项目架构说明

本项目使用 **多阶段构建**：
1. **构建阶段**: 使用 Node.js 构建 React + Vite 应用
2. **生产阶段**: 使用 Nginx 提供静态文件服务

## 🔑 环境变量配置

### 重要说明

**本项目仅需配置 Supabase 环境变量**：
- ✅ **Supabase URL 和 Key**: 在构建时配置（必需）
- ❌ **阿里巴巴 API Key**: 用户在应用"设置"页面输入
- ❌ **科大讯飞密钥**: 用户在应用"设置"页面输入

### 方法 1: 使用 .env 文件（推荐）

1. 复制示例文件：
```bash
cp .env.example .env
```

2. 编辑 `.env` 文件，填入你的 Supabase 配置：
```env
# Supabase 配置（必需）
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**⚠️ 安全提示**: 不要将 `.env` 文件提交到 Git 仓库！

### 方法 2: 直接在构建命令中传递

也可以在构建时直接传递环境变量（见下方构建命令）。

## 🚀 快速开始

### 使用 Docker Compose（推荐）

1. 确保 `.env` 文件已配置
2. 构建并启动容器：
```bash
docker-compose up -d --build
```

3. 访问应用：
```
http://localhost:8080
```

4. 查看日志：
```bash
docker-compose logs -f
```

5. 停止服务：
```bash
docker-compose down
```

### 使用 Docker 命令

#### 1. 构建镜像

```bash
docker build \
  --build-arg VITE_SUPABASE_URL=https://your-project.supabase.co \
  --build-arg VITE_SUPABASE_ANON_KEY=your_supabase_anon_key \
  -t ai-travel-planner:latest .
```

#### 2. 运行容器

```bash
docker run -d \
  -p 8080:80 \
  --name ai-travel-planner \
  ai-travel-planner:latest
```

#### 3. 访问应用

打开浏览器访问：`http://localhost:8080`

## 🔧 高级配置

### 修改端口

编辑 `docker-compose.yml`：
```yaml
ports:
  - "3000:80"  # 将 8080 改为你想要的端口
```

### 自定义 Nginx 配置

编辑 `nginx.conf` 文件来自定义 Nginx 行为，例如：
- 添加 HTTPS 支持
- 配置反向代理
- 调整缓存策略

### 健康检查

容器包含健康检查配置，每 30 秒检查一次应用状态。

## 📦 镜像管理

### 查看镜像
```bash
docker images | grep ai-travel-planner
```

### 导出镜像
```bash
docker save -o ai-travel-planner.tar ai-travel-planner:latest
```

### 导入镜像
```bash
docker load -i ai-travel-planner.tar
```

### 推送到 Docker Hub
```bash
# 1. 登录
docker login

# 2. 打标签
docker tag ai-travel-planner:latest your-username/ai-travel-planner:latest

# 3. 推送
docker push your-username/ai-travel-planner:latest
```

## 🌐 生产环境部署

### 1. 使用云服务商

#### Docker Hub + 云服务器
```bash
# 服务器上拉取镜像
docker pull your-username/ai-travel-planner:latest

# 运行容器
docker run -d -p 80:80 --name ai-travel-planner \
  --restart unless-stopped \
  your-username/ai-travel-planner:latest
```

#### AWS ECS / Azure Container Instances / Google Cloud Run
这些服务都支持直接部署 Docker 镜像，配置环境变量即可。

### 2. 使用 HTTPS

建议使用 Nginx 反向代理或 Traefik 来处理 HTTPS：

```yaml
# 使用 Traefik 的 docker-compose 示例
version: '3.8'

services:
  traefik:
    image: traefik:v2.10
    command:
      - "--providers.docker=true"
      - "--entrypoints.web.address=:80"
      - "--entrypoints.websecure.address=:443"
      - "--certificatesresolvers.myresolver.acme.tlschallenge=true"
      - "--certificatesresolvers.myresolver.acme.email=your-email@example.com"
      - "--certificatesresolvers.myresolver.acme.storage=/letsencrypt/acme.json"
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - "/var/run/docker.sock:/var/run/docker.sock:ro"
      - "./letsencrypt:/letsencrypt"

  ai-travel-planner:
    build: .
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.app.rule=Host(`yourdomain.com`)"
      - "traefik.http.routers.app.entrypoints=websecure"
      - "traefik.http.routers.app.tls.certresolver=myresolver"
```

## 🐛 故障排查

### 容器无法启动
```bash
# 查看容器日志
docker logs ai-travel-planner

# 查看容器状态
docker ps -a
```

### 环境变量未生效
- 确认 `.env` 文件在项目根目录
- 确认环境变量名称正确（必须以 `VITE_` 开头）
- 重新构建镜像：`docker-compose up -d --build`

### 端口被占用
```bash
# Windows
netstat -ano | findstr :8080

# 修改 docker-compose.yml 中的端口映射
ports:
  - "3000:80"
```

### 构建缓存问题
```bash
# 清除构建缓存
docker builder prune

# 强制重新构建
docker-compose build --no-cache
```

## 📊 性能优化

1. **多阶段构建**: 已使用，大幅减小镜像体积
2. **Nginx Gzip**: 已启用，压缩传输内容
3. **静态资源缓存**: 已配置 1 年缓存
4. **Alpine 基础镜像**: 使用轻量级 Alpine Linux

## 🔒 安全建议

1. ✅ 不要在镜像中硬编码敏感信息
2. ✅ 使用 `.dockerignore` 排除不必要的文件
3. ✅ 定期更新基础镜像
4. ✅ 使用非 root 用户运行（Nginx 默认已配置）
5. ✅ 启用 HTTPS（生产环境必须）
6. ✅ 限制容器资源使用

## 📝 关于 Supabase 和其他 API

### Supabase 配置

Supabase 是一个云服务，项目通过 API 连接，无需在 Docker 中运行 Supabase。

**配置方式**：
- Supabase URL 和 Key 通过环境变量传递
- 在构建时注入到前端代码中
- 前端直接连接 Supabase 云服务

**确保**：
- Supabase 项目已创建并配置
- API Key 和 URL 正确
- Supabase 允许来自你的域名的请求（CORS 配置）

### 其他 API Key 配置

**阿里巴巴 API** 和 **科大讯飞语音识别** 的密钥：
- ✅ 不需要在构建时配置
- ✅ 用户首次使用时在应用内"设置"页面输入
- ✅ 密钥保存在浏览器 LocalStorage 中
- ✅ 更安全，每个用户使用自己的密钥

## 📚 相关文档

- [Vite 环境变量文档](https://vitejs.dev/guide/env-and-mode.html)
- [Docker 最佳实践](https://docs.docker.com/develop/dev-best-practices/)
- [Nginx 配置指南](https://nginx.org/en/docs/)
- [Supabase 文档](https://supabase.com/docs)

## 🆘 需要帮助？

遇到问题？检查：
1. `.env` 文件是否正确配置
2. Docker 和 Docker Compose 版本是否满足要求
3. 端口是否被占用
4. 防火墙设置
5. Supabase 项目是否正常运行

---

**最后更新**: 2025年11月11日
