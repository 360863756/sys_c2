#!/bin/bash

echo "========================================"
echo "C2 Client - Linux 打包脚本"
echo "========================================"
echo ""

# 检查 Python
if ! command -v python3 &> /dev/null; then
    echo "[错误] 未找到 Python 3，请先安装 Python 3"
    exit 1
fi

echo "[1/4] 检查并安装 PyInstaller..."
pip3 install pyinstaller > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "[错误] PyInstaller 安装失败"
    exit 1
fi

echo "[2/4] 清理旧的构建文件..."
rm -rf build dist c2-client.spec

echo "[2.5/4] 修复 env.config 文件编码..."
python3 fix_env_config.py env.config || echo "[警告] 修复 env.config 失败，继续打包..."

echo "[3/4] 开始打包..."
pyinstaller --onefile \
    --name c2-client \
    --add-data "env.config:." \
    --hidden-import=uvicorn.lifespan.on \
    --hidden-import=uvicorn.lifespan.off \
    --hidden-import=uvicorn.protocols.websockets.auto \
    --hidden-import=uvicorn.protocols.http.auto \
    --hidden-import=uvicorn.protocols.websockets.websockets_impl \
    --hidden-import=uvicorn.protocols.http.httptools_impl \
    --hidden-import=uvicorn.protocols.http.h11_impl \
    --hidden-import=uvicorn.loops.auto \
    --hidden-import=uvicorn.loops.asyncio \
    --hidden-import=uvicorn.loops.uvloop \
    --hidden-import=pyngrok \
    --hidden-import=pyngrok.ngrok \
    --hidden-import=pyngrok.process \
    --hidden-import=pyngrok.conf \
    --hidden-import=pyngrok.exception \
    --hidden-import=fastapi \
    --hidden-import=fastapi.applications \
    --hidden-import=fastapi.routing \
    --hidden-import=fastapi.middleware \
    --hidden-import=fastapi.middleware.cors \
    --hidden-import=pydantic \
    --hidden-import=pydantic.fields \
    --hidden-import=websockets \
    --hidden-import=websockets.server \
    --hidden-import=websockets.client \
    --hidden-import=websockets.protocol \
    --hidden-import=requests \
    --hidden-import=multipart \
    --hidden-import=multipart.multipart \
    --hidden-import=pkg_resources \
    --hidden-import=pkg_resources.py2_warn \
    --hidden-import=setuptools \
    main.py

if [ $? -ne 0 ]; then
    echo "[错误] 打包失败"
    exit 1
fi

echo "[4/4] 打包完成！"
echo ""
echo "========================================"
echo "打包成功！"
echo "========================================"
echo ""
echo "可执行文件位置: dist/c2-client"
echo ""
echo "使用方法:"
echo "  1. 将 dist/c2-client 复制到目标服务器"
echo "  2. 将 env.config 文件放在同一目录"
echo "  3. 编辑 env.config 设置 SERVER_URL 等配置"
echo "  4. 添加执行权限: chmod +x c2-client"
echo "  5. 运行: ./c2-client"
echo ""
