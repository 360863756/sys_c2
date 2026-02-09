# C2 系统

分为两个独立项目：客户端项目和服务端项目。

## 项目结构

```
sys_c2/
├── client/          # 客户端项目（Python）
│   ├── main.py      # 客户端主程序
│   ├── config.py    # 配置文件
│   ├── handlers/    # 处理器模块
│   └── tunnel/      # ngrok 隧道
│
└── server/          # 服务端项目（Next.js）
    ├── app/         # Next.js 应用
    │   ├── api/     # API Routes
    │   └── clients/ # 客户端管理页面
    └── lib/         # 工具库
```

## 快速开始

### 1. 启动服务端

```bash
cd server
npm install
npm run dev
```

服务端运行在 `http://localhost:6888`

### 2. 启动客户端

```bash
cd client
pip install -r requirements.txt

# 配置服务端地址
export SERVER_URL=http://your-server-ip:6888
export SERVER_API_KEY=your_key

# 如果需要 ngrok
export NGROK_AUTH_TOKEN=your_token

python main.py
```

## 工作流程

1. **客户端启动**: 运行 `python main.py` 或打包后的 exe/sh
2. **连接服务端**: 尝试连接配置的服务端地址
3. **ngrok 穿透**: 如果无法直连，自动启动 ngrok 隧道
4. **注册到服务端**: 向服务端发送注册信息
5. **服务端显示**: 在 Web 界面中显示客户端
6. **操作客户端**: 双击客户端，进行文件操作、命令执行等

## 详细文档

- [客户端项目文档](client/README.md)
- [服务端项目文档](server/README.md)
- [项目结构说明](PROJECT_STRUCTURE.md)
