"""
客户端配置文件
"""
import os
from typing import Optional

class Config:
    """客户端配置"""
    # 客户端服务配置
    HOST: str = os.getenv("CLIENT_HOST", "0.0.0.0")
    PORT: int = int(os.getenv("CLIENT_PORT", "8080"))
    
    # API 认证
    API_KEY: Optional[str] = os.getenv("CLIENT_API_KEY", None)
    
    SERVER_URL: Optional[str] = os.getenv("SERVER_URL", "https://manometrical-martha-unalleviatedly.ngrok-free.dev")
    SERVER_API_KEY: Optional[str] = os.getenv("SERVER_API_KEY", None)
    
    # ngrok 配置
    NGROK_AUTH_TOKEN: Optional[str] = os.getenv("NGROK_AUTH_TOKEN", "2PXdi2BPMNVYkSgTn4bpzuMKRIv_83FNoseixz4MaX5N4A5XZ")
    NGROK_ENABLED: bool = os.getenv("NGROK_ENABLED", "false").lower() == "true"
    
    # 安全配置
    ALLOWED_FILE_PATHS: list = []
    ALLOWED_COMMANDS: list = []
    
    # 日志配置
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
