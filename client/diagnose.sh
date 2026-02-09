#!/bin/bash
# C2 Client 诊断脚本
# 用于检查客户端服务状态、ngrok 隧道状态和连接问题

echo "=========================================="
echo "C2 Client 诊断工具"
echo "=========================================="
echo ""

# 1. 检查客户端服务状态
echo "[1/5] 检查 systemd 服务状态..."
if systemctl is-active --quiet c2-client 2>/dev/null; then
    echo "✓ c2-client 服务正在运行"
    systemctl status c2-client --no-pager -l | head -20
else
    echo "✗ c2-client 服务未运行"
fi
echo ""

# 2. 检查客户端进程
echo "[2/5] 检查客户端进程..."
CLIENT_PIDS=$(pgrep -f "c2-client\|python.*main.py" 2>/dev/null)
if [ -n "$CLIENT_PIDS" ]; then
    echo "✓ 找到客户端进程:"
    ps aux | grep -E "c2-client|python.*main.py" | grep -v grep
else
    echo "✗ 未找到客户端进程"
fi
echo ""

# 3. 检查 ngrok 进程和隧道
echo "[3/5] 检查 ngrok 隧道..."
NGROK_PIDS=$(pgrep -f "ngrok" 2>/dev/null)
if [ -n "$NGROK_PIDS" ]; then
    echo "✓ ngrok 进程正在运行:"
    ps aux | grep ngrok | grep -v grep
    echo ""
    echo "  检查 ngrok API (http://127.0.0.1:4040/api/tunnels)..."
    if command -v curl >/dev/null 2>&1; then
        TUNNEL_INFO=$(curl -s http://127.0.0.1:4040/api/tunnels 2>/dev/null)
        if [ -n "$TUNNEL_INFO" ]; then
            echo "$TUNNEL_INFO" | grep -o '"public_url":"[^"]*"' | head -1
        else
            echo "  ⚠ 无法连接到 ngrok API（可能 ngrok 版本较旧）"
        fi
    else
        echo "  ⚠ curl 未安装，无法检查 ngrok API"
    fi
else
    echo "✗ ngrok 进程未运行"
fi
echo ""

# 4. 检查端口监听
echo "[4/5] 检查端口监听状态..."
PORT=8080
if command -v netstat >/dev/null 2>&1; then
    LISTENING=$(netstat -tlnp 2>/dev/null | grep ":$PORT " || netstat -tln 2>/dev/null | grep ":$PORT ")
elif command -v ss >/dev/null 2>&1; then
    LISTENING=$(ss -tlnp 2>/dev/null | grep ":$PORT " || ss -tln 2>/dev/null | grep ":$PORT ")
else
    LISTENING=""
fi

if [ -n "$LISTENING" ]; then
    echo "✓ 端口 $PORT 正在监听:"
    echo "$LISTENING"
else
    echo "✗ 端口 $PORT 未监听"
fi
echo ""

# 5. 检查客户端日志
echo "[5/5] 检查最近的客户端日志..."
if systemctl is-active --quiet c2-client 2>/dev/null; then
    echo "最近 20 行日志:"
    journalctl -u c2-client -n 20 --no-pager 2>/dev/null | tail -20
else
    echo "服务未运行，无法查看日志"
fi
echo ""

# 6. 测试本地连接
echo "[6/6] 测试本地连接..."
if command -v curl >/dev/null 2>&1; then
    echo "测试 http://localhost:$PORT/health ..."
    HEALTH_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" http://localhost:$PORT/health 2>/dev/null)
    HTTP_CODE=$(echo "$HEALTH_RESPONSE" | grep "HTTP_CODE:" | cut -d: -f2)
    if [ "$HTTP_CODE" = "200" ]; then
        echo "✓ 本地健康检查成功 (HTTP $HTTP_CODE)"
    else
        echo "✗ 本地健康检查失败 (HTTP ${HTTP_CODE:-N/A})"
    fi
else
    echo "⚠ curl 未安装，跳过连接测试"
fi
echo ""

echo "=========================================="
echo "诊断完成"
echo "=========================================="
echo ""
echo "如果发现问题，请尝试："
echo "1. 重启服务: sudo systemctl restart c2-client"
echo "2. 查看完整日志: sudo journalctl -u c2-client -f"
echo "3. 检查配置文件: cat /etc/c2-client/env.conf"
