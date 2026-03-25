# 可覆盖基础镜像，便于在 Docker Hub 不稳定时切换镜像源
ARG NODE_IMAGE=node:18-alpine
ARG NGINX_IMAGE=nginx:alpine

# 多阶段构建 - 构建阶段
FROM ${NODE_IMAGE} AS builder

# 设置工作目录
WORKDIR /app

# 复制 package.json 和 package-lock.json
COPY frontend/package*.json ./

# 安装依赖
RUN npm ci

# 复制源代码
COPY frontend/ ./

# 构建应用（只有 Supabase 配置需要在构建时提供）
# 阿里和科大讯飞的 key 由用户在 UI 界面输入
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY

# 设置环境变量用于构建
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY

RUN npm run build

# 生产阶段 - 使用 Nginx 提供静态文件
FROM ${NGINX_IMAGE}

# 复制自定义 Nginx 配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 从构建阶段复制构建产物
COPY --from=builder /app/dist /usr/share/nginx/html

# 暴露端口
EXPOSE 80

# 启动 Nginx
CMD ["nginx", "-g", "daemon off;"]
