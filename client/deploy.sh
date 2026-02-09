#!/bin/bash

# C2 Client Linux 自动部署脚本
# 使用方法: sudo ./deploy.sh

set -e  # 遇到错误立即退出

echo "========================================"
echo "C2 Client Linux 部署脚本"
echo "========================================"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查是否为 root 用户
if [ "$EUID" -ne 0 ]; then 
    echo -e "${RED}错误: 请使用 sudo 运行此脚本${NC}"
    exit 1
fi

# 配置变量
DEPLOY_DIR="/opt/c2-client"
SERVICE_USER="${SUDO_USER:-$USER}"
SERVICE_NAME="c2-client"
ENV_FILE="/etc/c2-client/env.conf"

echo "部署目录: $DEPLOY_DIR"
echo "服务用户: $SERVICE_USER"
echo ""

# 1. 检查 Python 3
echo "[1/8] 检查 Python 3..."
if ! command -v python3 &> /dev/null; then
    echo -e "${YELLOW}Python 3 未安装，正在安装...${NC}"
    if command -v apt-get &> /dev/null; then
        apt-get update
        apt-get install -y python3 python3-pip python3-venv
    elif command -v yum &> /dev/null; then
        yum install -y python3 python3-pip
    elif command -v dnf &> /dev/null; then
        dnf install -y python3 python3-pip
    else
        echo -e "${RED}错误: 无法自动安装 Python 3，请手动安装${NC}"
        exit 1
    fi
fi

# 检查 python3-venv 是否可用
if ! python3 -m venv --help &> /dev/null; then
    echo -e "${YELLOW}python3-venv 未安装，正在安装...${NC}"
    if command -v apt-get &> /dev/null; then
        PYTHON_VERSION=$(python3 --version | grep -oP '\d+\.\d+' | head -1)
        apt-get install -y "python${PYTHON_VERSION}-venv" || apt-get install -y python3-venv
    elif command -v yum &> /dev/null; then
        yum install -y python3-venv || yum install -y python3-virtualenv
    elif command -v dnf &> /dev/null; then
        dnf install -y python3-venv
    else
        echo -e "${RED}错误: 无法自动安装 python3-venv，请手动安装${NC}"
        exit 1
    fi
fi

echo -e "${GREEN}✓ Python 3 已安装: $(python3 --version)${NC}"

# 2. 创建部署目录
echo ""
echo "[2/8] 创建部署目录..."
mkdir -p "$DEPLOY_DIR"
chown -R "$SERVICE_USER:$SERVICE_USER" "$DEPLOY_DIR"
echo -e "${GREEN}✓ 目录已创建: $DEPLOY_DIR${NC}"

# 3. 复制项目文件
echo ""
echo "[3/8] 复制项目文件..."
if [ -f "main.py" ]; then
    # 在项目目录中运行
    cp -r . "$DEPLOY_DIR/"
    echo -e "${GREEN}✓ 文件已复制${NC}"
else
    echo -e "${YELLOW}警告: 未找到 main.py，请确保在项目目录中运行此脚本${NC}"
    echo "或者手动将项目文件复制到 $DEPLOY_DIR"
    read -p "是否继续？(y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# 4. 创建虚拟环境并安装依赖
echo ""
echo "[4/8] 安装依赖..."
cd "$DEPLOY_DIR"

# 删除旧的虚拟环境（如果存在但有问题）
if [ -d "venv" ] && [ ! -f "venv/bin/pip" ]; then
    echo "删除有问题的虚拟环境..."
    rm -rf venv
fi

# 创建虚拟环境
if [ ! -d "venv" ]; then
    echo "创建虚拟环境..."
    if [ "$SERVICE_USER" = "root" ] || [ "$EUID" -eq 0 ]; then
        python3 -m venv venv
    else
        sudo -u "$SERVICE_USER" python3 -m venv venv
    fi
    
    # 验证虚拟环境是否创建成功
    if [ ! -f "venv/bin/pip" ]; then
        echo -e "${RED}错误: 虚拟环境创建失败，pip 未找到${NC}"
        echo "尝试使用 ensurepip 安装 pip..."
        python3 -m ensurepip --upgrade || python3 -m pip install --user pip
        # 重新创建虚拟环境
        rm -rf venv
        python3 -m venv venv --without-pip
        venv/bin/python3 -m pip install --upgrade pip
    fi
fi

# 验证 pip 是否存在
if [ ! -f "venv/bin/pip" ]; then
    echo -e "${RED}错误: 虚拟环境中未找到 pip${NC}"
    echo "尝试手动安装 pip..."
    venv/bin/python3 -m ensurepip --upgrade || venv/bin/python3 -m pip install --upgrade pip
fi

echo "安装 Python 依赖..."
if [ "$SERVICE_USER" = "root" ] || [ "$EUID" -eq 0 ]; then
    "$DEPLOY_DIR/venv/bin/pip" install --upgrade pip
    "$DEPLOY_DIR/venv/bin/pip" install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple --trusted-host pypi.tuna.tsinghua.edu.cn
else
    sudo -u "$SERVICE_USER" "$DEPLOY_DIR/venv/bin/pip" install --upgrade pip
    sudo -u "$SERVICE_USER" "$DEPLOY_DIR/venv/bin/pip" install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple --trusted-host pypi.tuna.tsinghua.edu.cn
fi
echo -e "${GREEN}✓ 依赖已安装${NC}"

# 5. 创建环境变量文件
echo ""
echo "[5/8] 配置环境变量..."
mkdir -p /etc/c2-client

if [ ! -f "$ENV_FILE" ]; then
    echo "创建环境变量文件..."
    cat > "$ENV_FILE" << EOF
# 客户端服务配置
CLIENT_HOST=0.0.0.0
CLIENT_PORT=8080
CLIENT_API_KEY=

# 服务端配置（必需）
SERVER_URL=http://34.218.73.184:6888
SERVER_API_KEY=

# ngrok 配置（如果无法直连服务端）
NGROK_AUTH_TOKEN=
NGROK_ENABLED=false

# 日志配置
LOG_LEVEL=INFO
EOF
    chmod 600 "$ENV_FILE"
    echo -e "${YELLOW}⚠ 请编辑 $ENV_FILE 设置正确的环境变量${NC}"
else
    echo -e "${GREEN}✓ 环境变量文件已存在${NC}"
fi

# 6. 创建 systemd 服务
echo ""
echo "[6/8] 创建 systemd 服务..."
cat > "/etc/systemd/system/$SERVICE_NAME.service" << EOF
[Unit]
Description=C2 Client Service
After=network.target

[Service]
Type=simple
User=$SERVICE_USER
Group=$SERVICE_USER
WorkingDirectory=$DEPLOY_DIR
EnvironmentFile=$ENV_FILE
ExecStart=$DEPLOY_DIR/venv/bin/python3 $DEPLOY_DIR/main.py
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=$SERVICE_NAME

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
echo -e "${GREEN}✓ systemd 服务已创建${NC}"

# 7. 配置防火墙
echo ""
echo "[7/8] 配置防火墙..."
if command -v ufw &> /dev/null; then
    ufw allow 8080/tcp 2>/dev/null || true
    echo -e "${GREEN}✓ UFW 防火墙已配置${NC}"
elif command -v firewall-cmd &> /dev/null; then
    firewall-cmd --permanent --add-port=8080/tcp 2>/dev/null || true
    firewall-cmd --reload 2>/dev/null || true
    echo -e "${GREEN}✓ firewalld 防火墙已配置${NC}"
else
    echo -e "${YELLOW}⚠ 未检测到防火墙工具，请手动配置端口 8080${NC}"
fi

# 8. 启动服务
echo ""
echo "[8/8] 启动服务..."
systemctl enable "$SERVICE_NAME"
systemctl restart "$SERVICE_NAME"

sleep 2

if systemctl is-active --quiet "$SERVICE_NAME"; then
    echo -e "${GREEN}✓ 服务已启动${NC}"
else
    echo -e "${RED}✗ 服务启动失败${NC}"
    echo "查看日志: sudo journalctl -u $SERVICE_NAME -n 50"
    exit 1
fi

echo ""
echo "========================================"
echo -e "${GREEN}部署完成！${NC}"
echo "========================================"
echo ""
echo "服务状态:"
systemctl status "$SERVICE_NAME" --no-pager -l
echo ""
echo "常用命令:"
echo "  查看状态: sudo systemctl status $SERVICE_NAME"
echo "  查看日志: sudo journalctl -u $SERVICE_NAME -f"
echo "  重启服务: sudo systemctl restart $SERVICE_NAME"
echo "  停止服务: sudo systemctl stop $SERVICE_NAME"
echo ""
echo -e "${YELLOW}重要: 请编辑 $ENV_FILE 设置正确的环境变量${NC}"
echo ""
