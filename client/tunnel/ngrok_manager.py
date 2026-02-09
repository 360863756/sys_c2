"""
ngrok 隧道管理
"""
import logging
from typing import Optional, Dict, Any
from pyngrok import ngrok, conf
from config import Config

logger = logging.getLogger(__name__)


class NgrokManager:
    """ngrok 隧道管理器"""
    
    def __init__(self):
        self.tunnel: Optional[ngrok.NgrokTunnel] = None
        self.public_url: Optional[str] = None
    
    def start_tunnel(self, port: int, auth_token: Optional[str] = None) -> Dict[str, Any]:
        """启动 ngrok 隧道"""
        try:
            if auth_token:
                ngrok.set_auth_token(auth_token)
            elif Config.NGROK_AUTH_TOKEN:
                ngrok.set_auth_token(Config.NGROK_AUTH_TOKEN)
            
            self.tunnel = ngrok.connect(port, bind_tls=True)
            self.public_url = self.tunnel.public_url
            
            logger.info(f"ngrok 隧道已启动: {self.public_url}")
            
            return {
                "success": True,
                "public_url": self.public_url,
                "local_port": port,
                "tunnel_url": self.tunnel.public_url
            }
        except Exception as e:
            logger.error(f"启动 ngrok 隧道失败: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }
    
    def stop_tunnel(self) -> Dict[str, Any]:
        """停止 ngrok 隧道"""
        try:
            if self.tunnel:
                ngrok.disconnect(self.tunnel.public_url)
                self.tunnel = None
                self.public_url = None
                logger.info("ngrok 隧道已停止")
                return {"success": True, "message": "隧道已停止"}
            else:
                return {"success": False, "message": "没有活动的隧道"}
        except Exception as e:
            logger.error(f"停止 ngrok 隧道失败: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }
    
    def get_tunnel_info(self) -> Dict[str, Any]:
        """获取当前隧道信息"""
        if self.tunnel:
            return {
                "active": True,
                "public_url": self.public_url,
                "local_port": self.tunnel.config.get("addr", "unknown")
            }
        else:
            return {
                "active": False,
                "public_url": None
            }
    
    def __del__(self):
        """析构函数，确保隧道被关闭"""
        if self.tunnel:
            try:
                self.stop_tunnel()
            except:
                pass
