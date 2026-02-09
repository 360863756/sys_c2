"""
文件操作处理器
"""
import os
from pathlib import Path
from typing import Dict, Any
from fastapi import HTTPException
from config import Config


class FileHandler:
    """文件操作处理类"""
    
    @staticmethod
    def validate_path(file_path: str) -> Path:
        """验证文件路径是否安全"""
        path = Path(file_path).resolve()
        
        if Config.ALLOWED_FILE_PATHS:
            allowed = False
            for allowed_path in Config.ALLOWED_FILE_PATHS:
                try:
                    allowed_base = Path(allowed_path).resolve()
                    if path.is_relative_to(allowed_base):
                        allowed = True
                        break
                except:
                    pass
            
            if not allowed:
                raise HTTPException(
                    status_code=403,
                    detail=f"文件路径不在允许的范围内: {file_path}"
                )
        
        return path
    
    @staticmethod
    def read_file(file_path: str) -> Dict[str, Any]:
        """读取文件内容"""
        try:
            path = FileHandler.validate_path(file_path)
            
            if not path.exists():
                raise HTTPException(status_code=404, detail=f"文件不存在: {file_path}")
            
            if not path.is_file():
                raise HTTPException(status_code=400, detail=f"路径不是文件: {file_path}")
            
            with open(path, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read()
            
            return {
                "success": True,
                "path": str(path),
                "content": content,
                "size": len(content)
            }
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"读取文件失败: {str(e)}")
    
    @staticmethod
    def write_file(file_path: str, content: str, mode: str = "w") -> Dict[str, Any]:
        """写入文件内容"""
        try:
            path = FileHandler.validate_path(file_path)
            path.parent.mkdir(parents=True, exist_ok=True)
            
            with open(path, mode, encoding='utf-8') as f:
                f.write(content)
            
            return {
                "success": True,
                "path": str(path),
                "message": f"文件写入成功 (模式: {mode})",
                "size": len(content)
            }
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"写入文件失败: {str(e)}")
    
    @staticmethod
    def list_directory(dir_path: str) -> Dict[str, Any]:
        """列出目录内容"""
        try:
            path = FileHandler.validate_path(dir_path)
            
            if not path.exists():
                raise HTTPException(status_code=404, detail=f"目录不存在: {dir_path}")
            
            if not path.is_dir():
                raise HTTPException(status_code=400, detail=f"路径不是目录: {dir_path}")
            
            items = []
            for item in path.iterdir():
                items.append({
                    "name": item.name,
                    "path": str(item),
                    "type": "directory" if item.is_dir() else "file",
                    "size": item.stat().st_size if item.is_file() else None
                })
            
            return {
                "success": True,
                "path": str(path),
                "items": items,
                "count": len(items)
            }
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"列出目录失败: {str(e)}")
