# C2 Server 服务端项目

基于 Next.js 的 C2 服务端管理平台。

## 功能特性

- ✅ **客户端注册**: 接收客户端自动注册
- ✅ **客户端管理**: 查看、删除客户端
- ✅ **Web 界面**: Next.js Web 管理界面
- ✅ **代理操作**: 通过服务端代理操作客户端（文件、命令等）
- ✅ **实时状态**: 显示客户端在线/离线状态

## 安装

```bash
npm install
```

## 配置

创建 `.env.local` 文件：

```env
# 服务端配置（可选）
SERVER_API_KEY=your_server_api_key
```

## 运行

```bash
# 开发模式
npm run dev

# 生产模式
npm run build
npm start
```

访问 `http://localhost:6888` 查看管理界面。

## API 端点

- `GET /api/health` - 健康检查
- `POST /api/clients/register` - 客户端注册
- `GET /api/clients` - 获取所有客户端
- `GET /api/clients/{id}` - 获取客户端信息
- `POST /api/clients/{id}/heartbeat` - 客户端心跳
- `DELETE /api/clients/{id}` - 删除客户端
- `POST /api/clients/{id}/proxy/file/list` - 代理：列出目录
- `POST /api/clients/{id}/proxy/file/read` - 代理：读取文件
- `POST /api/clients/{id}/proxy/file/write` - 代理：写入文件
- `DELETE /api/clients/{id}/proxy/file/delete` - 代理：删除文件
- `POST /api/clients/{id}/proxy/terminal/execute` - 代理：执行命令

## 项目结构

```
server/
├── app/
│   ├── api/              # API Routes
│   │   ├── clients/      # 客户端相关 API
│   │   └── health/       # 健康检查
│   ├── clients/[id]/    # 客户端详情页面
│   ├── layout.tsx       # 根布局
│   ├── page.tsx         # 首页（客户端列表）
│   └── globals.css      # 全局样式
├── lib/
│   └── storage.ts       # 客户端存储管理
└── data/                # 数据目录（自动创建）
    └── clients.json     # 客户端数据文件
```

## 使用说明

1. **启动服务端**: `npm run dev`
2. **客户端注册**: 客户端启动后会自动注册到服务端
3. **查看客户端**: 在首页查看所有已注册的客户端
4. **操作客户端**: 双击客户端打开详情页面，可以进行文件操作和命令执行
