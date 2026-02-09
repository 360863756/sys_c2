@echo off
echo ========================================
echo C2 Client - Windows 打包脚本
echo ========================================
echo.

REM 检查 Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到 Python，请先安装 Python 3
    pause
    exit /b 1
)

echo [1/4] 检查并安装 PyInstaller 和 setuptools...
pip install --upgrade pyinstaller setuptools >nul 2>&1
if errorlevel 1 (
    echo [错误] PyInstaller 安装失败
    pause
    exit /b 1
)

echo [2/4] 清理旧的构建文件...
REM 检查并关闭正在运行的 c2-client.exe
echo 检查是否有 c2-client.exe 正在运行...
tasklist /FI "IMAGENAME eq c2-client.exe" 2>NUL | find /I /N "c2-client.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo [警告] 发现 c2-client.exe 正在运行，正在关闭...
    taskkill /F /IM c2-client.exe >NUL 2>&1
    timeout /t 2 /nobreak >NUL
)

REM 尝试删除旧的构建文件
if exist build rmdir /s /q build 2>NUL
if exist dist (
    echo 正在删除 dist 目录...
    REM 先尝试删除 dist 目录下的文件
    if exist dist\c2-client.exe (
        echo 尝试删除旧的 c2-client.exe...
        del /F /Q dist\c2-client.exe >NUL 2>&1
        if errorlevel 1 (
            echo [错误] 无法删除 dist\c2-client.exe，可能正在运行或被锁定
            echo 请手动关闭 c2-client.exe 或重启文件资源管理器，然后重试
            pause
            exit /b 1
        )
    )
    rmdir /s /q dist 2>NUL
)
if exist c2-client.spec del /q c2-client.spec 2>NUL

REM 重新创建 dist 目录
if not exist dist mkdir dist

echo [2.5/4] 修复 env.config 文件编码...
python fix_env_config.py env.config 2>NUL
if errorlevel 1 (
    echo [警告] 修复 env.config 失败，继续打包...
)

echo [3/4] 开始打包（静默模式，无控制台窗口）...
pyinstaller --onefile ^
    --noconsole ^
    --name c2-client ^
    --add-data "env.config;." ^
    --hidden-import=uvicorn.lifespan.on ^
    --hidden-import=uvicorn.lifespan.off ^
    --hidden-import=uvicorn.protocols.websockets.auto ^
    --hidden-import=uvicorn.protocols.http.auto ^
    --hidden-import=uvicorn.protocols.websockets.websockets_impl ^
    --hidden-import=uvicorn.protocols.http.httptools_impl ^
    --hidden-import=uvicorn.protocols.http.h11_impl ^
    --hidden-import=uvicorn.loops.auto ^
    --hidden-import=uvicorn.loops.asyncio ^
    --hidden-import=uvicorn.loops.uvloop ^
    --hidden-import=pyngrok ^
    --hidden-import=pyngrok.ngrok ^
    --hidden-import=pyngrok.process ^
    --hidden-import=pyngrok.conf ^
    --hidden-import=pyngrok.exception ^
    --hidden-import=fastapi ^
    --hidden-import=fastapi.applications ^
    --hidden-import=fastapi.routing ^
    --hidden-import=fastapi.middleware ^
    --hidden-import=fastapi.middleware.cors ^
    --hidden-import=pydantic ^
    --hidden-import=pydantic.fields ^
    --hidden-import=websockets ^
    --hidden-import=websockets.server ^
    --hidden-import=websockets.client ^
    --hidden-import=websockets.protocol ^
    --hidden-import=requests ^
    --hidden-import=multipart ^
    --hidden-import=multipart.multipart ^
    --hidden-import=pkg_resources ^
    --hidden-import=pkg_resources.py2_warn ^
    --hidden-import=setuptools ^
    main.py

if errorlevel 1 (
    echo [错误] 打包失败
    pause
    exit /b 1
)

echo [4/4] 打包完成！
echo.
echo ========================================
echo 打包成功！
echo ========================================
echo.
echo 可执行文件位置: dist\c2-client.exe
echo.
echo 使用方法:
echo   1. 将 dist\c2-client.exe 复制到目标目录
echo   2. 将 env.config 文件放在同一目录
echo   3. 编辑 env.config 设置 SERVER_URL 等配置
echo   4. 运行 c2-client.exe
echo.
pause
