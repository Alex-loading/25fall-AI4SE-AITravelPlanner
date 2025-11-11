# AI Travel Planner - Docker 快速启动

## 🚀 快速开始（3 步）

### 1️⃣ 配置环境变量

```powershell
# 复制环境变量模板
Copy-Item .env.example .env

# 编辑 .env 文件，填入你的 Supabase 配置
# 注意：阿里巴巴和科大讯飞的 key 由用户在应用内输入
```

### 2️⃣ 构建并启动

```powershell
# 使用 Docker Compose 构建并启动
docker-compose up -d --build
```

### 3️⃣ 访问应用

打开浏览器访问: **http://localhost:8080**

---

## 📋 常用命令

```powershell
# 查看运行状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down

# 重启服务
docker-compose restart

# 查看容器资源使用
docker stats ai-travel-planner
```

---

## 🔑 关于 API 配置

### Supabase 配置（必需）

**重要**: Supabase 是云服务，不需要在 Docker 中运行！

你需要在 `.env` 文件中配置：
- `VITE_SUPABASE_URL`: 你的 Supabase 项目 URL
- `VITE_SUPABASE_ANON_KEY`: 你的 Supabase 匿名密钥

这些值会在**构建时**注入到前端代码中，应用会直接连接到 Supabase 云服务。

#### 获取 Supabase 配置

1. 登录 [Supabase Dashboard](https://app.supabase.com/)
2. 选择你的项目
3. 进入 Settings → API
4. 复制 `URL` 和 `anon public` key

### 其他 API Key（用户输入）

**阿里巴巴 API** 和 **科大讯飞语音识别** 的密钥：
- ✅ 不需要在构建时配置
- ✅ 用户在应用内"设置"页面输入
- ✅ 密钥保存在浏览器中
- ✅ 每个用户使用自己的密钥，更安全

---

## 📦 镜像导出（可选）

如果需要将镜像分享给他人：

```powershell
# 导出镜像为 tar 文件
docker save -o ai-travel-planner.tar ai-travel-planner:latest

# 在另一台机器导入
docker load -i ai-travel-planner.tar
```

---

## 🌐 生产环境部署

### 使用自定义域名

1. 配置域名解析指向服务器 IP
2. 修改 `docker-compose.yml` 将端口改为 80:
   ```yaml
   ports:
     - "80:80"
   ```
3. 建议配置 HTTPS（参考完整文档）

### 推送到 Docker Hub

```powershell
# 登录 Docker Hub
docker login

# 打标签
docker tag ai-travel-planner:latest your-username/ai-travel-planner:latest

# 推送
docker push your-username/ai-travel-planner:latest
```

---

## 🐛 故障排查

### 问题: 容器启动失败

```powershell
# 查看详细日志
docker logs ai-travel-planner

# 检查容器状态
docker ps -a
```

### 问题: 端口被占用

```powershell
# 查看端口占用
netstat -ano | findstr :8080

# 修改端口: 编辑 docker-compose.yml
ports:
  - "3000:80"  # 改为其他端口
```

### 问题: 环境变量未生效

- ✅ 确认 `.env` 文件在项目根目录
- ✅ 确认所有变量都以 `VITE_` 开头
- ✅ 重新构建: `docker-compose up -d --build`

---

## 📚 完整文档

详细信息请参考: [DOCKER-DEPLOYMENT-GUIDE.md](./DOCKER-DEPLOYMENT-GUIDE.md)

---

**提示**: 第一次构建可能需要几分钟时间，请耐心等待。
