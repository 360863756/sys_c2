"""
C2 Client 示例客户端
用于测试 C2 Client 服务的功能
"""
import requests
import json
import sys


class C2Client:
    """C2 Client 客户端类"""
    
    def __init__(self, base_url: str, api_key: str = None):
        """
        初始化客户端
        
        Args:
            base_url: 服务器地址，如 http://localhost:8080
            api_key: API 密钥（可选）
        """
        self.base_url = base_url.rstrip('/')
        self.headers = {}
        if api_key:
            self.headers["X-API-Key"] = api_key
    
    def send_message(self, message: dict) -> dict:
        """发送消息"""
        response = requests.post(
            f"{self.base_url}/api/message",
            json={"message": message},
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()
    
    def read_file(self, file_path: str) -> dict:
        """读取文件"""
        response = requests.post(
            f"{self.base_url}/api/file/read",
            json={"path": file_path},
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()
    
    def write_file(self, file_path: str, content: str, mode: str = "w") -> dict:
        """写入文件"""
        response = requests.post(
            f"{self.base_url}/api/file/write",
            json={"path": file_path, "content": content, "mode": mode},
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()
    
    def list_directory(self, dir_path: str) -> dict:
        """列出目录"""
        response = requests.post(
            f"{self.base_url}/api/file/list",
            json={"path": dir_path},
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()
    
    def execute_command(self, command: str, cwd: str = None, timeout: int = 30) -> dict:
        """执行命令"""
        response = requests.post(
            f"{self.base_url}/api/terminal/execute",
            json={"command": command, "cwd": cwd, "timeout": timeout},
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()
    
    def open_terminal(self, cwd: str = None) -> dict:
        """打开终端"""
        response = requests.post(
            f"{self.base_url}/api/terminal/open",
            json={"cwd": cwd} if cwd else {},
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()
    
    def get_tunnel_status(self) -> dict:
        """获取隧道状态"""
        response = requests.get(
            f"{self.base_url}/api/tunnel/status",
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()
    
    def start_tunnel(self, port: int = None, auth_token: str = None) -> dict:
        """启动隧道"""
        params = {}
        if port:
            params["port"] = port
        if auth_token:
            params["auth_token"] = auth_token
        
        response = requests.post(
            f"{self.base_url}/api/tunnel/start",
            params=params,
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()
    
    def stop_tunnel(self) -> dict:
        """停止隧道"""
        response = requests.post(
            f"{self.base_url}/api/tunnel/stop",
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()


def main():
    """示例用法"""
    import os
    
    # 从环境变量读取配置
    base_url = os.getenv("C2_SERVER_URL", "http://localhost:8080")
    api_key = os.getenv("C2_API_KEY", None)
    
    # 创建客户端
    client = C2Client(base_url, api_key)
    
    print("=" * 50)
    print("C2 Client 示例测试")
    print("=" * 50)
    
    try:
        # 1. 发送消息
        print("\n1. 发送消息...")
        result = client.send_message({
            "type": "test",
            "data": "Hello from client!"
        })
        print(json.dumps(result, indent=2, ensure_ascii=False))
        
        # 2. 执行命令
        print("\n2. 执行命令...")
        import platform
        if platform.system() == "Windows":
            result = client.execute_command("echo Hello World")
        else:
            result = client.execute_command("echo Hello World")
        print(json.dumps(result, indent=2, ensure_ascii=False))
        
        # 3. 列出当前目录
        print("\n3. 列出当前目录...")
        result = client.list_directory(".")
        print(json.dumps(result, indent=2, ensure_ascii=False))
        
        # 4. 获取隧道状态
        print("\n4. 获取隧道状态...")
        result = client.get_tunnel_status()
        print(json.dumps(result, indent=2, ensure_ascii=False))
        
        print("\n" + "=" * 50)
        print("测试完成！")
        print("=" * 50)
        
    except requests.exceptions.RequestException as e:
        print(f"\n错误: {e}")
        if hasattr(e, 'response') and e.response is not None:
            print(f"响应: {e.response.text}")
        sys.exit(1)


if __name__ == "__main__":
    main()
