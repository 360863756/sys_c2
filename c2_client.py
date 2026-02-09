"""
C2 Client 服务端
独立运行的服务，提供 API 和 WebSocket 功能
"""
import logging
import sys
from fastapi import FastAPI, HTTPException, Header, Depends, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict, Any
import uvicorn
import asyncio
import json

import config
from handlers.file_handler import FileHandler
from handlers.terminal_handler import TerminalHandler
from handlers.message_handler import MessageHandler
from handlers.websocket_manager import websocket_manager
from handlers.client_registrar import ClientRegistrar
from tunnel.ngrok_manager import NgrokManager

# 配置日志
logging.basicConfig(
    level=getattr(logging, config.Config.LOG_LEVEL),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# 创建 FastAPI 应用
app = FastAPI(
    title="C2 Client",
    description="跨平台 C2 客户端服务",
    version="1.0.0"
)

# 添加 CORS 中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 初始化 ngrok 管理器
ngrok_manager = NgrokManager()


# 请求模型
class MessageRequest(BaseModel):
    """消息请求模型"""
    message: Dict[str, Any]
    timestamp: Optional[str] = None


class FileReadRequest(BaseModel):
    """文件读取请求模型"""
    path: str


class FileWriteRequest(BaseModel):
    """文件写入请求模型"""
    path: str
    content: str
    mode: Optional[str] = "w"  # 'w' 覆盖, 'a' 追加


class CommandRequest(BaseModel):
    """命令执行请求模型"""
    command: str
    cwd: Optional[str] = None
    timeout: Optional[int] = 30
    shell: Optional[bool] = True


class TerminalRequest(BaseModel):
    """终端打开请求模型"""
    cwd: Optional[str] = None


# API 认证依赖
async def verify_api_key(x_api_key: Optional[str] = Header(None)):
    """验证 API Key"""
    if config.Config.API_KEY:
        if x_api_key != config.Config.API_KEY:
            raise HTTPException(status_code=401, detail="无效的 API Key")
    return True


@app.get("/")
async def root():
    """根路径"""
    return {
        "service": "C2 Client",
        "version": "1.0.0",
        "status": "running"
    }


@app.get("/health")
async def health_check():
    """健康检查"""
    return {"status": "healthy"}


@app.get("/api/server/info", dependencies=[Depends(verify_api_key)])
async def get_server_info():
    """获取服务器详细信息"""
    import platform
    import sys
    import os
    from datetime import datetime
    
    try:
        tunnel_info = ngrok_manager.get_tunnel_info()
        
        return {
            "service": "C2 Client",
            "version": "1.0.0",
            "status": "running",
            "platform": {
                "system": platform.system(),
                "release": platform.release(),
                "version": platform.version(),
                "machine": platform.machine(),
                "processor": platform.processor(),
                "python_version": sys.version
            },
            "server": {
                "host": config.Config.HOST,
                "port": config.Config.PORT,
                "start_time": datetime.now().isoformat()
            },
            "tunnel": tunnel_info,
            "connection_type": "ngrok" if tunnel_info.get("active") else "direct"
        }
    except Exception as e:
        logger.error(f"获取服务器信息失败: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/message", dependencies=[Depends(verify_api_key)])
async def receive_message(request: MessageRequest):
    """接收客户端消息并广播到 WebSocket 客户端"""
    try:
        result = MessageHandler.process_message(request.message)
        
        # 广播消息到所有 WebSocket 客户端
        await websocket_manager.broadcast({
            "type": "message",
            "data": request.message,
            "result": result
        })
        
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"处理消息失败: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket 端点"""
    await websocket_manager.connect(websocket)
    try:
        # 发送历史消息
        history = websocket_manager.get_message_history(50)
        for msg in history:
            await websocket_manager.send_personal_message(
                json.dumps(msg, ensure_ascii=False),
                websocket
            )
        
        # 保持连接
        while True:
            data = await websocket.receive_text()
            # 可以处理客户端发送的消息
            logger.debug(f"收到 WebSocket 消息: {data}")
    except WebSocketDisconnect:
        websocket_manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket 错误: {str(e)}")
        websocket_manager.disconnect(websocket)


@app.get("/api/messages/history", dependencies=[Depends(verify_api_key)])
async def get_message_history(limit: int = 100):
    """获取消息历史记录"""
    try:
        history = websocket_manager.get_message_history(limit)
        return {
            "success": True,
            "count": len(history),
            "messages": history
        }
    except Exception as e:
        logger.error(f"获取消息历史失败: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/file/read", dependencies=[Depends(verify_api_key)])
async def read_file(request: FileReadRequest):
    """读取文件"""
    try:
        result = FileHandler.read_file(request.path)
        return JSONResponse(content=result)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"读取文件失败: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/file/write", dependencies=[Depends(verify_api_key)])
async def write_file(request: FileWriteRequest):
    """写入文件"""
    try:
        result = FileHandler.write_file(request.path, request.content, request.mode)
        return JSONResponse(content=result)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"写入文件失败: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/file/list", dependencies=[Depends(verify_api_key)])
async def list_directory(request: FileReadRequest):
    """列出目录内容"""
    try:
        result = FileHandler.list_directory(request.path)
        return JSONResponse(content=result)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"列出目录失败: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/file/delete", dependencies=[Depends(verify_api_key)])
async def delete_file(path: str):
    """删除文件或目录"""
    import os
    import shutil
    try:
        file_path = FileHandler.validate_path(path)
        
        if not file_path.exists():
            raise HTTPException(status_code=404, detail=f"文件或目录不存在: {path}")
        
        if file_path.is_file():
            os.remove(file_path)
            message = "文件删除成功"
        elif file_path.is_dir():
            shutil.rmtree(file_path)
            message = "目录删除成功"
        else:
            raise HTTPException(status_code=400, detail=f"无效的路径类型: {path}")
        
        return {
            "success": True,
            "path": str(file_path),
            "message": message
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"删除文件失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"删除失败: {str(e)}")


@app.post("/api/terminal/execute", dependencies=[Depends(verify_api_key)])
async def execute_command(request: CommandRequest):
    """执行命令"""
    try:
        result = TerminalHandler.execute_command(
            request.command,
            request.cwd,
            request.timeout,
            request.shell
        )
        return JSONResponse(content=result)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"执行命令失败: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/terminal/open", dependencies=[Depends(verify_api_key)])
async def open_terminal(request: TerminalRequest):
    """打开终端"""
    try:
        result = TerminalHandler.open_terminal(request.cwd)
        return JSONResponse(content=result)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"打开终端失败: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/tunnel/status", dependencies=[Depends(verify_api_key)])
async def get_tunnel_status():
    """获取 ngrok 隧道状态"""
    try:
        result = ngrok_manager.get_tunnel_info()
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"获取隧道状态失败: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/tunnel/start", dependencies=[Depends(verify_api_key)])
async def start_tunnel(port: Optional[int] = None, auth_token: Optional[str] = None):
    """启动 ngrok 隧道"""
    try:
        tunnel_port = port or config.Config.PORT
        result = ngrok_manager.start_tunnel(tunnel_port, auth_token)
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"启动隧道失败: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/tunnel/stop", dependencies=[Depends(verify_api_key)])
async def stop_tunnel():
    """停止 ngrok 隧道"""
    try:
        result = ngrok_manager.stop_tunnel()
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"停止隧道失败: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.on_event("startup")
async def startup_event():
    """启动事件"""
    logger.info(f"C2 Client 服务启动在 {config.Config.HOST}:{config.Config.PORT}")
    
    # 如果配置了自动启动 ngrok
    if config.Config.NGROK_ENABLED:
        logger.info("正在启动 ngrok 隧道...")
        result = ngrok_manager.start_tunnel(config.Config.PORT)
        if result.get("success"):
            logger.info(f"ngrok 隧道已启动: {result.get('public_url')}")
        else:
            logger.warning(f"ngrok 隧道启动失败: {result.get('error')}")
    
    # 自动注册到外部 Web 客户端（如果配置了）
    if config.Config.WEB_CLIENT_URL:
        logger.info(f"正在向 Web 客户端注册: {config.Config.WEB_CLIENT_URL}")
        # 使用线程执行注册，避免阻塞启动
        import threading
        def register():
            ClientRegistrar.auto_register()
        threading.Thread(target=register, daemon=True).start()


@app.on_event("shutdown")
async def shutdown_event():
    """关闭事件"""
    logger.info("正在关闭 C2 Client 服务...")
    ngrok_manager.stop_tunnel()


def main():
    """主函数"""
    uvicorn.run(
        app,
        host=config.Config.HOST,
        port=config.Config.PORT,
        log_level=config.Config.LOG_LEVEL.lower()
    )


if __name__ == "__main__":
    main()
