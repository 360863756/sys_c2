#!/usr/bin/env python3
"""
修复 env.config 文件编码问题
移除 BOM 并确保使用 UTF-8 编码
"""
import os
import sys

def fix_env_config(file_path):
    """修复 env.config 文件的编码问题"""
    if not os.path.exists(file_path):
        print(f"错误: 文件不存在: {file_path}")
        return False
    
    try:
        # 尝试多种编码读取
        content = None
        encodings = ['utf-8-sig', 'utf-8', 'gbk', 'latin-1']
        
        for encoding in encodings:
            try:
                with open(file_path, 'r', encoding=encoding) as f:
                    content = f.read()
                print(f"✓ 使用 {encoding} 编码成功读取文件")
                break
            except (UnicodeDecodeError, UnicodeError):
                continue
        
        if content is None:
            print("错误: 无法读取文件，尝试了多种编码都失败")
            return False
        
        # 移除 BOM
        if content.startswith('\ufeff'):
            content = content[1:]
            print("✓ 已移除 BOM")
        
        # 移除其他不可见字符（如零宽字符）
        content = content.replace('\u200b', '').replace('\u200c', '').replace('\u200d', '')
        content = content.replace('\ufeff', '')
        
        # 使用 UTF-8 无 BOM 编码保存
        with open(file_path, 'w', encoding='utf-8', newline='\n') as f:
            f.write(content)
        
        print(f"✓ 文件已修复并保存为 UTF-8 编码（无 BOM）")
        return True
        
    except Exception as e:
        print(f"错误: 处理文件时出错: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == '__main__':
    # 默认处理当前目录的 env.config
    script_dir = os.path.dirname(os.path.abspath(__file__))
    env_config_path = os.path.join(script_dir, 'env.config')
    
    if len(sys.argv) > 1:
        env_config_path = sys.argv[1]
    
    print(f"正在修复文件: {env_config_path}")
    print("-" * 50)
    
    if fix_env_config(env_config_path):
        print("-" * 50)
        print("修复完成！")
        sys.exit(0)
    else:
        print("-" * 50)
        print("修复失败！")
        sys.exit(1)
