# 从 Docker 镜像 tar 文件部署指南

> 本指南面向获得了 `ai-travel-planner.tar` 文件的用户，详细说明如何从零开始部署应用。

## 📋 前置要求

### 1. 安装 Docker

#### Windows 用户
1. 下载 [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/)
2. 运行安装程序
3. 重启计算机
4. 启动 Docker Desktop
5. 验证安装：
   ```powershell
   docker --version
   docker-compose --version
   ```

#### Mac 用户
1. 下载 [Docker Desktop for Mac](https://www.docker.com/products/docker-desktop/)
2. 拖动到应用程序文件夹
3. 启动 Docker Desktop
4. 验证安装：
   ```bash
   docker --version
   docker-compose --version
   ```

#### Linux 用户
```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get install docker.io docker-compose

# 启动 Docker 服务
sudo systemctl start docker
sudo systemctl enable docker

# 验证安装
docker --version
docker-compose --version
```

### 2. 创建 Supabase 项目

1. 访问 [Supabase](https://supabase.com/) 并注册账号（免费）
2. 点击 "New Project" 创建新项目
3. 填写项目信息：
   - **Name**: AI-Travel-Planner（或自定义名称）
   - **Database Password**: 设置一个强密码
   - **Region**: 选择离您最近的区域
4. 等待项目创建完成（约 2 分钟）

## 🚀 部署步骤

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

### 步骤 3：获取 Supabase 配置

1. 登录 [Supabase Dashboard](https://app.supabase.com/)
2. 选择您的项目
3. 点击左侧菜单 **Settings** → **API**
4. 复制以下信息：
   - **Project URL** (格式：`https://xxxxx.supabase.co`)
   - **anon public** key (一长串字符)

### 步骤 4：配置数据库

1. 在 Supabase Dashboard 点击左侧的 **SQL Editor**
2. 点击 **New query**
3. 复制并粘贴以下 SQL 代码：

```sql
-- ====================================
-- AI Travel Planner 数据库初始化脚本
-- ====================================

-- 1. 创建 profiles 表（用户配置信息）
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT,
    phone TEXT,
    travel_themes TEXT[],
    travel_pace TEXT,
    api_keys_encrypted TEXT,
    alibaba_bailian_api_key TEXT,
    xunfei_api_key TEXT,
    amap_api_key TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 创建 travel_plans 表（旅行计划）
CREATE TABLE IF NOT EXISTS public.travel_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    destination TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    total_budget NUMERIC(10, 2),
    travelers_count INTEGER,
    plan_data JSONB,
    status TEXT DEFAULT 'draft',
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 创建 expenses 表（消费记录）
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID NOT NULL REFERENCES public.travel_plans(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    expense_date DATE,
    location TEXT,
    receipt_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. 创建索引以提升查询性能
CREATE INDEX IF NOT EXISTS idx_travel_plans_user_id ON public.travel_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_travel_plans_created_at ON public.travel_plans(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_plan_id ON public.expenses(plan_id);
CREATE INDEX IF NOT EXISTS idx_expenses_user_id ON public.expenses(user_id);

-- 5. 启用行级安全策略 (Row Level Security)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.travel_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- 6. 创建 profiles 表的安全策略
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- 7. 创建 travel_plans 表的安全策略
CREATE POLICY "Users can view own travel plans"
    ON public.travel_plans FOR SELECT
    USING (auth.uid() = user_id OR is_public = TRUE);

CREATE POLICY "Users can create own travel plans"
    ON public.travel_plans FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own travel plans"
    ON public.travel_plans FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own travel plans"
    ON public.travel_plans FOR DELETE
    USING (auth.uid() = user_id);

-- 8. 创建 expenses 表的安全策略
CREATE POLICY "Users can view own expenses"
    ON public.expenses FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create own expenses"
    ON public.expenses FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own expenses"
    ON public.expenses FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own expenses"
    ON public.expenses FOR DELETE
    USING (auth.uid() = user_id);

-- 9. 创建触发器函数：自动更新 updated_at 字段
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 10. 为表添加自动更新触发器
DROP TRIGGER IF EXISTS set_updated_at_profiles ON public.profiles;
CREATE TRIGGER set_updated_at_profiles
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_updated_at_travel_plans ON public.travel_plans;
CREATE TRIGGER set_updated_at_travel_plans
    BEFORE UPDATE ON public.travel_plans
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_updated_at_expenses ON public.expenses;
CREATE TRIGGER set_updated_at_expenses
    BEFORE UPDATE ON public.expenses
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- 11. 创建触发器函数：自动创建用户 profile
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, username)
    VALUES (NEW.id, NEW.email);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. 为新用户注册添加触发器
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- ====================================
-- 初始化完成！
-- ====================================
-- 现在可以：
-- ✅ 用户注册时自动创建 profile
-- ✅ 创建和管理旅行计划
-- ✅ 记录消费明细
-- ✅ 所有数据都有行级安全保护
```

4. 点击 **Run** 执行 SQL
5. 确认所有语句执行成功（没有错误提示）

### 步骤 5：创建配置文件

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
# Supabase 配置（从步骤 3 获取）
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# 注意：请替换为您实际的 Supabase 信息
```

保存并关闭文件。

### 步骤 6：创建 Docker Compose 文件

在同一目录创建 `docker-compose.yml` 文件：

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

### 步骤 7：启动应用

```powershell
# 启动容器
docker-compose up -d

# 查看启动日志
docker-compose logs -f
```

等待容器启动完成（约 10-30 秒）。

### 步骤 8：访问应用

打开浏览器，访问：**http://localhost:8080**

您应该能看到 AI Travel Planner 的登录页面！

## ✅ 验证部署

### 1. 测试用户注册

1. 点击"注册"按钮
2. 输入邮箱和密码
3. 查收验证邮件（检查垃圾邮件箱）
4. 点击验证链接

### 2. 测试登录

1. 使用注册的邮箱和密码登录
2. 成功后应该进入主界面

### 3. 配置 API Keys

1. 点击"设置"页面
2. 输入以下 API Keys（需自行申请）：
   - **阿里巴巴 API Key**: [申请地址](https://help.aliyun.com/zh/dashscope/)
   - **科大讯飞**：App ID、API Secret、API Key
   - **高德地图**：Web 服务 Key、安全密钥

3. 保存配置

### 4. 创建旅行计划

1. 点击"创建计划"
2. 输入目的地、日期、预算等信息
3. 点击"生成计划"
4. 验证 AI 生成的旅行计划

## 🛠️ 管理命令

```powershell
# 查看容器状态
docker-compose ps

# 查看实时日志
docker-compose logs -f

# 停止应用
docker-compose down

# 重启应用
docker-compose restart

# 更新配置后重启
docker-compose down
docker-compose up -d
```

## 🔧 常见问题排查

### 问题 1：无法访问 localhost:8080

**解决方案：**
```powershell
# 检查容器是否运行
docker ps

# 检查端口是否被占用
netstat -ano | findstr :8080  # Windows
lsof -i :8080                 # Linux/Mac

# 如果端口被占用，修改 docker-compose.yml 中的端口
# 将 "8080:80" 改为 "8081:80" 或其他可用端口
```

### 问题 2：登录后显示"连接错误"

**原因：** Supabase 配置错误

**解决方案：**
1. 检查 `.env` 文件中的 URL 和 Key 是否正确
2. 确认 Supabase 项目处于活动状态
3. 验证数据库表是否创建成功

### 问题 3：收不到验证邮件

**解决方案：**
1. 检查垃圾邮件箱
2. 在 Supabase Dashboard → Authentication → Settings 中配置 SMTP（可选）
3. 临时方案：在 Supabase Dashboard → Authentication → Users 中手动确认用户

### 问题 4：容器启动失败

**解决方案：**
```powershell
# 查看详细日志
docker-compose logs -f

# 检查 .env 文件格式
# 确保没有多余的空格或引号

# 重新导入镜像
docker load -i ai-travel-planner.tar
docker-compose up -d
```

### 问题 5：API 调用失败

**原因：** 用户 API Keys 未配置或配置错误

**解决方案：**
1. 进入"设置"页面
2. 确认所有 API Keys 正确填写
3. 测试各项 API 功能
4. 查看浏览器控制台的错误信息

## 📚 API Keys 申请指南

### 阿里巴巴通义千问
1. 访问 [阿里云百炼](https://help.aliyun.com/zh/dashscope/)
2. 注册并实名认证
3. 创建应用获取 API Key
4. 免费额度：新用户有免费试用

### 科大讯飞语音识别
1. 访问 [讯飞开放平台](https://www.xfyun.cn/)
2. 注册开发者账号
3. 创建"语音听写"应用
4. 获取 App ID、API Secret、API Key

### 高德地图
1. 访问 [高德开放平台](https://lbs.amap.com/)
2. 注册开发者账号
3. 创建应用（类型选择"Web 服务"）
4. 获取 Key 和安全密钥

详细申请步骤请参考：
- [阿里巴巴 API 配置指南](./QUICKSTART-ALIBABA-API.md)
- [高德地图配置指南](./amap-key-setup-guide.md)

## 🔒 安全建议

1. **不要分享 .env 文件**：包含敏感的 Supabase 配置
2. **定期更新密码**：在 Supabase 和应用中定期更新密码
3. **使用 HTTPS**：生产环境建议配置反向代理和 SSL 证书
4. **备份数据**：定期在 Supabase Dashboard 中导出数据
5. **API Key 安全**：不要分享个人 API Keys

## 📞 获取帮助

如果遇到问题：

1. 查看 [完整文档](../DOCKER-README.md)
2. 检查 [常见问题](../DOCKER-README.md#❓-常见问题)
3. 查看容器日志：`docker-compose logs -f`
4. 联系开发团队或提交 Issue

## 🎉 恭喜！

您已经成功部署 AI Travel Planner！现在可以：

- ✅ 注册和管理用户账号
- ✅ 输入自己的 API Keys
- ✅ 使用 AI 生成旅行计划
- ✅ 语音输入目的地
- ✅ 查看历史计划和预算分析

祝您旅行愉快！🌍✈️
