#!/bin/bash

# C2 Client 清理脚本
# 删除 deploy.sh 创建的所有服务和文件

SERVICE_NAME="c2-client"
DEPLOY_DIR="/opt/c2-client"
ENV_FILE="/etc/c2-client/env.conf"
SERVICE_FILE="/etc/systemd/system/${SERVICE_NAME}.service"

echo "========================================"
echo "C2 Client - 清理脚本"
echo "========================================"
echo ""

# 检查是否有 root 权限
if [ "$EUID" -ne 0 ]; then
    echo "错误: 需要 root 权限运行此脚本"
    echo "请使用: sudo ./cleanup.sh"
    exit 1
fi

echo "[1/5] 停止并禁用 systemd 服务..."
if systemctl is-active --quiet "$SERVICE_NAME" 2>/dev/null; then
    systemctl stop "$SERVICE_NAME"
    echo "✓ 服务已停止"
else
    echo "  服务未运行"
fi

if systemctl is-enabled --quiet "$SERVICE_NAME" 2>/dev/null; then
    systemctl disable "$SERVICE_NAME"
    echo "✓ 服务已禁用"
else
    echo "  服务未启用"
fi

echo ""
echo "[2/5] 删除 systemd 服务文件..."
if [ -f "$SERVICE_FILE" ]; then
    rm -f "$SERVICE_FILE"
    echo "✓ 服务文件已删除: $SERVICE_FILE"
else
    echo "  服务文件不存在"
fi

# 重新加载 systemd
systemctl daemon-reload
echo "✓ systemd 已重新加载"

echo ""
echo "[3/5] 停止所有相关进程..."
# 查找并停止所有 c2-client 相关进程
pkill -f "c2-client" 2>/dev/null && echo "✓ 已停止 c2-client 进程" || echo "  未找到运行中的进程"

# 查找并停止所有 ngrok 进程（由客户端启动的）
pkill -f "ngrok.*8080" 2>/dev/null && echo "✓ 已停止 ngrok 进程" || echo "  未找到 ngrok 进程"

# 查找并停止 Python 进程（运行 main.py 的）
pkill -f "python.*main.py" 2>/dev/null && echo "✓ 已停止 Python 进程" || echo "  未找到 Python 进程"

echo ""
echo "[4/5] 删除部署目录..."
read -p "是否删除部署目录 $DEPLOY_DIR? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    if [ -d "$DEPLOY_DIR" ]; then
        rm -rf "$DEPLOY_DIR"
        echo "✓ 部署目录已删除: $DEPLOY_DIR"
    else
        echo "  部署目录不存在"
    fi
else
    echo "  跳过删除部署目录"
fi

echo ""
echo "[5/5] 删除配置文件..."
read -p "是否删除配置文件 $ENV_FILE? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    if [ -f "$ENV_FILE" ]; then
        rm -f "$ENV_FILE"
        echo "✓ 配置文件已删除: $ENV_FILE"
    else
        echo "  配置文件不存在"
    fi
    
    # 删除配置目录（如果为空）
    if [ -d "/etc/c2-client" ] && [ -z "$(ls -A /etc/c2-client)" ]; then
        rmdir /etc/c2-client
        echo "✓ 配置目录已删除: /etc/c2-client"
    fi
else
    echo "  跳过删除配置文件"
fi

echo ""
echo "========================================"
echo "清理完成！"
echo "========================================"
echo ""
echo "已删除的内容:"
echo "  - systemd 服务: $SERVICE_NAME"
echo "  - 服务文件: $SERVICE_FILE"
echo ""
echo "可选删除的内容:"
echo "  - 部署目录: $DEPLOY_DIR"
echo "  - 配置文件: $ENV_FILE"
echo ""
echo "验证清理结果:"
echo "  systemctl status $SERVICE_NAME"
echo "  ps aux | grep c2-client"
echo ""
