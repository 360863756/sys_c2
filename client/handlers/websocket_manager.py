"""
WebSocket 连接管理器
"""
import json
import logging
from typing import Dict, Set, Any
from fastapi import WebSocket
from datetime import datetime

logger = logging.getLogger(__name__)


class WebSocketManager:
    """WebSocket 连接管理器"""
    
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()
        self.message_history: list = []
        self.max_history = 1000
    
    async def connect(self, websocket: WebSocket):
        """接受 WebSocket 连接"""
        await websocket.accept()
        self.active_connections.add(websocket)
        logger.info(f"WebSocket 客户端已连接，当前连接数: {len(self.active_connections)}")
    
    def disconnect(self, websocket: WebSocket):
        """断开 WebSocket 连接"""
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"WebSocket 客户端已断开，当前连接数: {len(self.active_connections)}")
    
    async def send_personal_message(self, message: str, websocket: WebSocket):
        """向单个客户端发送消息"""
        try:
            await websocket.send_text(message)
        except Exception as e:
            logger.error(f"发送消息失败: {str(e)}")
            self.disconnect(websocket)
    
    async def broadcast(self, message: Dict[str, Any]):
        """向所有连接的客户端广播消息"""
        if not self.active_connections:
            return
        
        message_with_timestamp = {
            **message,
            "timestamp": datetime.now().isoformat()
        }
        
        self.message_history.append(message_with_timestamp)
        if len(self.message_history) > self.max_history:
            self.message_history.pop(0)
        
        message_json = json.dumps(message_with_timestamp, ensure_ascii=False)
        
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_text(message_json)
            except Exception as e:
                logger.error(f"广播消息失败: {str(e)}")
                disconnected.append(connection)
        
        for connection in disconnected:
            self.disconnect(connection)
    
    def get_message_history(self, limit: int = 100) -> list:
        """获取消息历史记录"""
        return self.message_history[-limit:]


# 全局 WebSocket 管理器实例
websocket_manager = WebSocketManager()
