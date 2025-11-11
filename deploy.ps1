# AI Travel Planner - Docker 部署脚本
# 用于 Windows PowerShell

param(
    [Parameter(Mandatory=$false)]
    [ValidateSet('build', 'start', 'stop', 'restart', 'logs', 'status', 'clean')]
    [string]$Action = 'start'
)

$ErrorActionPreference = "Stop"

Write-Host "================================" -ForegroundColor Cyan
Write-Host "AI Travel Planner - Docker 部署" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

function Test-DockerInstalled {
    try {
        docker --version | Out-Null
        docker-compose --version | Out-Null
        return $true
    }
    catch {
        return $false
    }
}

function Test-EnvFile {
    if (-Not (Test-Path ".env")) {
        Write-Host "❌ 未找到 .env 文件" -ForegroundColor Red
        Write-Host ""
        
        if (Test-Path ".env.example") {
            Write-Host "正在从 .env.example 创建 .env 文件..." -ForegroundColor Yellow
            Copy-Item ".env.example" ".env"
            Write-Host "✅ .env 文件已创建" -ForegroundColor Green
            Write-Host ""
            Write-Host "⚠️  请编辑 .env 文件，填入你的 Supabase 配置，然后重新运行此脚本" -ForegroundColor Yellow
            Write-Host ""
            Write-Host "需要配置的项:" -ForegroundColor Yellow
            Write-Host "  - VITE_SUPABASE_URL (必需)" -ForegroundColor White
            Write-Host "  - VITE_SUPABASE_ANON_KEY (必需)" -ForegroundColor White
            Write-Host ""
            Write-Host "注意: 阿里巴巴和科大讯飞的 API Key 由用户在应用内设置页面输入" -ForegroundColor Cyan
            Write-Host ""
            
            # 打开 .env 文件进行编辑
            notepad .env
            exit 1
        }
        else {
            Write-Host "❌ 也未找到 .env.example 文件" -ForegroundColor Red
            exit 1
        }
    }
    return $true
}

function Build-Application {
    Write-Host "🔨 开始构建 Docker 镜像..." -ForegroundColor Green
    docker-compose build --no-cache
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ 构建成功！" -ForegroundColor Green
    }
    else {
        Write-Host "❌ 构建失败" -ForegroundColor Red
        exit 1
    }
}

function Start-Application {
    Write-Host "🚀 启动应用..." -ForegroundColor Green
    docker-compose up -d
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ 应用已启动！" -ForegroundColor Green
        Write-Host ""
        Write-Host "🌐 访问地址: http://localhost:8080" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "查看日志: .\deploy.ps1 logs" -ForegroundColor Yellow
        Write-Host "查看状态: .\deploy.ps1 status" -ForegroundColor Yellow
    }
    else {
        Write-Host "❌ 启动失败" -ForegroundColor Red
        exit 1
    }
}

function Stop-Application {
    Write-Host "🛑 停止应用..." -ForegroundColor Yellow
    docker-compose down
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ 应用已停止" -ForegroundColor Green
    }
    else {
        Write-Host "❌ 停止失败" -ForegroundColor Red
        exit 1
    }
}

function Restart-Application {
    Write-Host "🔄 重启应用..." -ForegroundColor Yellow
    docker-compose restart
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ 应用已重启" -ForegroundColor Green
    }
    else {
        Write-Host "❌ 重启失败" -ForegroundColor Red
        exit 1
    }
}

function Show-Logs {
    Write-Host "📋 查看日志 (Ctrl+C 退出)..." -ForegroundColor Cyan
    docker-compose logs -f
}

function Show-Status {
    Write-Host "📊 应用状态:" -ForegroundColor Cyan
    Write-Host ""
    docker-compose ps
    Write-Host ""
    
    $containerId = docker ps -q -f name=ai-travel-planner
    if ($containerId) {
        Write-Host "💻 资源使用情况:" -ForegroundColor Cyan
        docker stats --no-stream $containerId
    }
}

function Clean-Resources {
    Write-Host "🧹 清理 Docker 资源..." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "这将执行以下操作:" -ForegroundColor Yellow
    Write-Host "  - 停止并删除容器" -ForegroundColor White
    Write-Host "  - 删除镜像" -ForegroundColor White
    Write-Host "  - 清理构建缓存" -ForegroundColor White
    Write-Host ""
    
    $confirm = Read-Host "确认继续? (y/N)"
    if ($confirm -ne 'y' -and $confirm -ne 'Y') {
        Write-Host "已取消" -ForegroundColor Yellow
        return
    }
    
    docker-compose down --rmi all --volumes
    docker builder prune -f
    
    Write-Host "✅ 清理完成" -ForegroundColor Green
}

# 主逻辑
if (-Not (Test-DockerInstalled)) {
    Write-Host "❌ 未检测到 Docker 或 Docker Compose" -ForegroundColor Red
    Write-Host ""
    Write-Host "请先安装 Docker Desktop:" -ForegroundColor Yellow
    Write-Host "https://www.docker.com/products/docker-desktop" -ForegroundColor Cyan
    exit 1
}

if ($Action -ne 'clean') {
    Test-EnvFile | Out-Null
}

switch ($Action) {
    'build' {
        Build-Application
    }
    'start' {
        Start-Application
    }
    'stop' {
        Stop-Application
    }
    'restart' {
        Restart-Application
    }
    'logs' {
        Show-Logs
    }
    'status' {
        Show-Status
    }
    'clean' {
        Clean-Resources
    }
}

Write-Host ""
Write-Host "================================" -ForegroundColor Cyan
