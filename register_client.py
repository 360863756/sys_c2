"""
独立的客户端注册脚本
可以在 c2_client 启动后单独运行此脚本来注册
"""
import argparse
import sys
import os
from handlers.client_registrar import ClientRegistrar


def main():
    parser = argparse.ArgumentParser(description='向 Web 客户端注册 C2 Client 服务器')
    parser.add_argument('--web-client-url', 
                       default=os.getenv('WEB_CLIENT_URL', 'http://localhost:3000'),
                       help='Web 客户端地址 (默认: http://localhost:3000)')
    parser.add_argument('--name', help='服务器名称')
    parser.add_argument('--api-key', help='API 密钥')
    parser.add_argument('--server-id', help='服务器 ID（用于更新已有服务器）')
    
    args = parser.parse_args()
    
    result = ClientRegistrar.register_to_web_client(
        web_client_url=args.web_client_url,
        server_name=args.name,
        api_key=args.api_key,
        server_id=args.server_id
    )
    
    if result.get("success"):
        print("✓ 注册成功!")
        print(f"  服务器 ID: {result.get('data', {}).get('serverId')}")
        sys.exit(0)
    else:
        print(f"✗ 注册失败: {result.get('error')}")
        sys.exit(1)


if __name__ == "__main__":
    main()
