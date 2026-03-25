#!/bin/bash
# AI Travel Planner - Docker 部署脚本
# 用于 Linux/Mac

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# 显示标题
echo -e "${CYAN}================================${NC}"
echo -e "${CYAN}AI Travel Planner - Docker 部署${NC}"
echo -e "${CYAN}================================${NC}"
echo ""

# 检查 Docker 是否安装
check_docker() {
    if ! command -v docker &> /dev/null || ! command -v docker-compose &> /dev/null; then
        echo -e "${RED}❌ 未检测到 Docker 或 Docker Compose${NC}"
        echo ""
        echo -e "${YELLOW}请先安装 Docker:${NC}"
        echo -e "${CYAN}https://docs.docker.com/get-docker/${NC}"
        exit 1
    fi
}

# 检查 .env 文件
check_env_file() {
    if [ ! -f ".env" ]; then
        echo -e "${RED}❌ 未找到 .env 文件${NC}"
        echo ""
        
        if [ -f ".env.example" ]; then
            echo -e "${YELLOW}正在从 .env.example 创建 .env 文件...${NC}"
            cp .env.example .env
            echo -e "${GREEN}✅ .env 文件已创建${NC}"
            echo ""
            echo -e "${YELLOW}⚠️  请编辑 .env 文件,填入你的 Supabase 配置,然后重新运行此脚本${NC}"
            echo ""
            echo -e "${YELLOW}需要配置的项:${NC}"
            echo "  - VITE_SUPABASE_URL (必需)"
            echo "  - VITE_SUPABASE_ANON_KEY (必需)"
            echo ""
            echo -e "${CYAN}注意: 阿里巴巴和科大讯飞的 API Key 由用户在应用内设置页面输入${NC}"
            echo ""
            
            # 尝试打开编辑器
            if command -v nano &> /dev/null; then
                nano .env
            elif command -v vim &> /dev/null; then
                vim .env
            else
                echo -e "${YELLOW}请手动编辑 .env 文件${NC}"
            fi
            exit 1
        else
            echo -e "${RED}❌ 也未找到 .env.example 文件${NC}"
            exit 1
        fi
    fi
}

# 构建应用
build_app() {
    echo -e "${GREEN}🔨 开始构建 Docker 镜像...${NC}"
    docker-compose build --no-cache
    echo -e "${GREEN}✅ 构建成功！${NC}"
}

# 启动应用
start_app() {
    echo -e "${GREEN}🚀 启动应用...${NC}"
    docker-compose up -d
    echo -e "${GREEN}✅ 应用已启动！${NC}"
    echo ""
    echo -e "${CYAN}🌐 访问地址: http://localhost:8080${NC}"
    echo ""
    echo -e "${YELLOW}查看日志: ./deploy.sh logs${NC}"
    echo -e "${YELLOW}查看状态: ./deploy.sh status${NC}"
}

# 停止应用
stop_app() {
    echo -e "${YELLOW}🛑 停止应用...${NC}"
    docker-compose down
    echo -e "${GREEN}✅ 应用已停止${NC}"
}

# 重启应用
restart_app() {
    echo -e "${YELLOW}🔄 重启应用...${NC}"
    docker-compose restart
    echo -e "${GREEN}✅ 应用已重启${NC}"
}

# 查看日志
show_logs() {
    echo -e "${CYAN}📋 查看日志 (Ctrl+C 退出)...${NC}"
    docker-compose logs -f
}

# 查看状态
show_status() {
    echo -e "${CYAN}📊 应用状态:${NC}"
    echo ""
    docker-compose ps
    echo ""
    
    CONTAINER_ID=$(docker ps -q -f name=ai-travel-planner)
    if [ ! -z "$CONTAINER_ID" ]; then
        echo -e "${CYAN}💻 资源使用情况:${NC}"
        docker stats --no-stream $CONTAINER_ID
    fi
}

# 清理资源
clean_resources() {
    echo -e "${YELLOW}🧹 清理 Docker 资源...${NC}"
    echo ""
    echo -e "${YELLOW}这将执行以下操作:${NC}"
    echo "  - 停止并删除容器"
    echo "  - 删除镜像"
    echo "  - 清理构建缓存"
    echo ""
    
    read -p "确认继续? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${YELLOW}已取消${NC}"
        return
    fi
    
    docker-compose down --rmi all --volumes
    docker builder prune -f
    echo -e "${GREEN}✅ 清理完成${NC}"
}

# 显示帮助
show_help() {
    echo "用法: ./deploy.sh [命令]"
    echo ""
    echo "命令:"
    echo "  build    - 构建 Docker 镜像"
    echo "  start    - 启动应用 (默认)"
    echo "  stop     - 停止应用"
    echo "  restart  - 重启应用"
    echo "  logs     - 查看日志"
    echo "  status   - 查看状态"
    echo "  clean    - 清理 Docker 资源"
    echo "  help     - 显示此帮助信息"
    echo ""
}

# 主逻辑
check_docker

ACTION=${1:-start}

if [ "$ACTION" != "clean" ]; then
    check_env_file
fi

case $ACTION in
    build)
        build_app
        ;;
    start)
        start_app
        ;;
    stop)
        stop_app
        ;;
    restart)
        restart_app
        ;;
    logs)
        show_logs
        ;;
    status)
        show_status
        ;;
    clean)
        clean_resources
        ;;
    help)
        show_help
        ;;
    *)
        echo -e "${RED}❌ 未知命令: $ACTION${NC}"
        echo ""
        show_help
        exit 1
        ;;
esac

echo ""
echo -e "${CYAN}================================${NC}"
