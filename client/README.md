# C2 Client 客户端项目

## 快速导航

- [安装](#安装)
- [配置](#配置)
- [运行](#运行)
- [打包](#打包)
- [部署到 Linux](#部署到-linux) ⭐

## 功能说明

客户端运行后：
1. 启动本地服务（默认端口 8080）
2. 尝试连接服务端
3. 如果连不上，自动使用 ngrok 穿透
4. 向服务端注册客户端信息
5. 代理服务端的操作（文件、命令等）

## 安装

### 方法 1: 如果遇到代理错误（ProxyError）

**Windows:**
```bash
install_no_proxy.bat
```

**Linux/Mac:**
```bash
chmod +x install_no_proxy.sh
./install_no_proxy.sh
```

### 方法 2: 手动禁用代理安装

**Windows (CMD):**
```cmd
set HTTP_PROXY=
set HTTPS_PROXY=
pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple --trusted-host pypi.tuna.tsinghua.edu.cn --proxy ""
```

**Linux/Mac:**
```bash
unset HTTP_PROXY
unset HTTPS_PROXY
pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple --trusted-host pypi.tuna.tsinghua.edu.cn --proxy ""
```

### 方法 3: 如果仍然失败

查看详细的代理问题解决方案：[PROXY_FIX.md](PROXY_FIX.md)

详细解决方案请查看 [install_fix.md](install_fix.md)

## 配置

### 环境变量

```bash
# 客户端服务配置
CLIENT_HOST=0.0.0.0
CLIENT_PORT=8080
CLIENT_API_KEY=your_client_api_key

# 服务端配置（必需）
SERVER_URL=http://your-server-ip:6888
SERVER_API_KEY=your_server_api_key

# ngrok 配置（如果无法直连服务端）
NGROK_AUTH_TOKEN=your_ngrok_token
NGROK_ENABLED=true
```

## 运行

### Linux/Mac

**方法 1: 使用启动脚本（推荐）**

```bash
# 给脚本添加执行权限
chmod +x start.sh

# 设置环境变量（必需）
export SERVER_URL=http://your-server-ip:6888

# 运行
./start.sh
```

启动脚本会自动：
- 检查 Python 环境
- 检查并安装依赖（如果缺少）
- 设置默认配置
- 启动客户端

**方法 2: 直接使用 Python**

```bash
python3 main.py
```

### Windows

```bash
python main.py
```

## 打包

### Windows (exe)

使用打包脚本：

```bash
build.bat
```

或手动打包：

```bash
pip install pyinstaller
pyinstaller --onefile --name c2_client main.py
```

打包后的可执行文件位于 `dist/c2_client.exe`

### Linux

#### 方法 1: 使用打包脚本（推荐）

```bash
chmod +x build_linux.sh
./build_linux.sh
```

打包后的可执行文件位于 `dist/c2_client`

#### 方法 2: 手动打包

```bash
pip3 install pyinstaller
pyinstaller --onefile --name c2_client main.py
```

#### 方法 3: 使用启动脚本（无需打包，推荐用于开发）

```bash
chmod +x start.sh
./start.sh
```

启动脚本会自动检查依赖并安装，然后运行项目。

## 工作流程

1. **启动本地服务**: 在配置的端口启动 FastAPI 服务
2. **尝试连接服务端**: 检查是否能直接连接到 `SERVER_URL`
3. **ngrok 穿透**: 如果无法直连，启动 ngrok 隧道
4. **注册到服务端**: 向服务端发送注册信息
5. **心跳保持**: 定期向服务端发送心跳，保持连接
6. **代理操作**: 接收服务端的文件操作、命令执行等请求

## 部署到 Linux

### 快速部署

**方法 1: 使用自动部署脚本（推荐）**

```bash
# 在项目目录中运行
sudo chmod +x deploy.sh
sudo ./deploy.sh
```

脚本会自动完成：
- 安装 Python 3（如需要）
- 创建部署目录
- 复制项目文件
- 安装依赖
- 配置环境变量
- 创建 systemd 服务
- 配置防火墙
- 启动服务

**方法 2: 手动部署**

详细步骤请参考：[DEPLOY.md](DEPLOY.md)

### 部署后管理

```bash
# 查看服务状态
sudo systemctl status c2-client

# 查看日志
sudo journalctl -u c2-client -f

# 重启服务
sudo systemctl restart c2-client

# 停止服务
sudo systemctl stop c2-client
```

### 配置文件位置

- 环境变量: `/etc/c2-client/env.conf`
- 服务文件: `/etc/systemd/system/c2-client.service`
- 项目目录: `/opt/c2-client`

详细部署文档请查看：[DEPLOY.md](DEPLOY.md)

## API 端点

- `GET /` - 客户端信息
- `GET /health` - 健康检查
- `GET /api/client/info` - 获取客户端详细信息
- `POST /api/file/*` - 文件操作
- `POST /api/terminal/*` - 终端操作
- `WS /ws` - WebSocket 连接
