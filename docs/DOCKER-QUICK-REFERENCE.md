# 🚀 Docker 部署快速参考

## 一句话总结
**只需配置 Supabase，其他 API 由用户在界面输入**

---

## 📝 配置清单

### ✅ 需要配置（.env 文件）
```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiI...
```

### ❌ 不需要配置（用户输入）
- 阿里巴巴 API Key → 设置页面
- 科大讯飞密钥 → 设置页面

---

## 🚀 部署命令

### Windows
```powershell
Copy-Item .env.example .env  # 复制配置
# 编辑 .env，填入 Supabase 信息
.\deploy.ps1                  # 一键部署
```

### Linux/Mac
```bash
cp .env.example .env         # 复制配置
# 编辑 .env，填入 Supabase 信息
chmod +x deploy.sh
./deploy.sh                   # 一键部署
```

### 手动部署
```bash
docker-compose up -d --build
```

---

## 🌐 访问地址
```
http://localhost:8080
```

---

## 🛠️ 常用命令

| 操作 | Windows | Linux/Mac |
|------|---------|-----------|
| 启动 | `.\deploy.ps1 start` | `./deploy.sh start` |
| 停止 | `.\deploy.ps1 stop` | `./deploy.sh stop` |
| 重启 | `.\deploy.ps1 restart` | `./deploy.sh restart` |
| 日志 | `.\deploy.ps1 logs` | `./deploy.sh logs` |
| 状态 | `.\deploy.ps1 status` | `./deploy.sh status` |
| 清理 | `.\deploy.ps1 clean` | `./deploy.sh clean` |

---

## 📦 镜像操作

```bash
# 导出
docker save -o ai-travel-planner.tar ai-travel-planner:latest

# 导入
docker load -i ai-travel-planner.tar

# 推送到 Docker Hub
docker tag ai-travel-planner:latest username/ai-travel-planner:latest
docker push username/ai-travel-planner:latest
```

---

## 🔧 端口修改

编辑 `docker-compose.yml`:
```yaml
ports:
  - "3000:80"  # 改为你想要的端口
```

---

## ❓ 常见问题

### Q: 为什么只配置 Supabase？
A: 其他 API 由用户自己申请并在应用内输入，更安全。

### Q: 如何获取 Supabase 配置？
A: 登录 [Supabase](https://app.supabase.com/) → 项目 → Settings → API

### Q: 端口被占用怎么办？
A: 修改 docker-compose.yml 中的端口号

### Q: 如何查看构建进度？
A: `docker-compose logs -f`

---

## 📚 详细文档

- [完整部署指南](./docs/DOCKER-DEPLOYMENT-GUIDE.md)
- [配置策略说明](./docs/API-CONFIG-STRATEGY.md)
- [快速启动](./docs/DOCKER-QUICKSTART.md)

---

## 🎯 使用流程

```
1. 管理员配置 Supabase → 构建镜像
2. 用户访问应用 → 注册账号
3. 用户进入设置 → 输入 API Key
4. 开始使用 → 智能旅行规划
```

---

**最后更新**: 2025-11-11
