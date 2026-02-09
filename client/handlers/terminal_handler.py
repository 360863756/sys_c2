"""
终端执行处理器
"""
import subprocess
import platform
import os
from typing import Dict, Any, Optional
from fastapi import HTTPException
from config import Config


class TerminalHandler:
    """终端执行处理类"""
    
    @staticmethod
    def validate_command(command: str) -> bool:
        """验证命令是否允许执行"""
        if Config.ALLOWED_COMMANDS:
            cmd_parts = command.strip().split()
            if cmd_parts:
                base_cmd = cmd_parts[0]
                if base_cmd not in Config.ALLOWED_COMMANDS:
                    return False
        return True
    
    @staticmethod
    def execute_command(
        command: str,
        cwd: Optional[str] = None,
        timeout: int = 30,
        shell: bool = True
    ) -> Dict[str, Any]:
        """执行命令"""
        try:
            if not TerminalHandler.validate_command(command):
                raise HTTPException(
                    status_code=403,
                    detail=f"命令不在允许列表中: {command}"
                )
            
            if cwd:
                cwd = os.path.abspath(cwd)
                if not os.path.exists(cwd):
                    raise HTTPException(status_code=400, detail=f"工作目录不存在: {cwd}")
            
            if shell:
                if platform.system() == "Windows":
                    shell_cmd = ["cmd", "/c", command]
                else:
                    shell_cmd = ["/bin/bash", "-c", command]
            else:
                shell_cmd = command.split()
            
            process = subprocess.Popen(
                shell_cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                cwd=cwd,
                shell=False,
                text=True,
                universal_newlines=True
            )
            
            try:
                stdout, stderr = process.communicate(timeout=timeout)
                return_code = process.returncode
            except subprocess.TimeoutExpired:
                process.kill()
                raise HTTPException(
                    status_code=408,
                    detail=f"命令执行超时 (>{timeout}秒)"
                )
            
            # 规范化输出格式：确保使用 \n 作为换行符
            if stdout:
                stdout = stdout.replace('\r\n', '\n').replace('\r', '\n')
            if stderr:
                stderr = stderr.replace('\r\n', '\n').replace('\r', '\n')
            
            return {
                "success": return_code == 0,
                "command": command,
                "return_code": return_code,
                "stdout": stdout,
                "stderr": stderr,
                "cwd": cwd or os.getcwd()
            }
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"执行命令失败: {str(e)}")
    
    @staticmethod
    def open_terminal(cwd: Optional[str] = None) -> Dict[str, Any]:
        """打开终端窗口"""
        try:
            system = platform.system()
            cwd = cwd or os.getcwd()
            
            if system == "Windows":
                command = f'start cmd /k "cd /d {cwd}"'
                subprocess.Popen(command, shell=True)
            elif system == "Linux":
                terminals = ["gnome-terminal", "xterm", "konsole", "terminator"]
                for term in terminals:
                    try:
                        subprocess.Popen([term, "--working-directory", cwd])
                        break
                    except FileNotFoundError:
                        continue
                else:
                    raise HTTPException(
                        status_code=500,
                        detail="未找到可用的终端程序"
                    )
            elif system == "Darwin":
                script = f'tell application "Terminal" to do script "cd {cwd}"'
                subprocess.Popen(["osascript", "-e", script])
            else:
                raise HTTPException(
                    status_code=500,
                    detail=f"不支持的操作系统: {system}"
                )
            
            return {
                "success": True,
                "message": f"终端已打开 (目录: {cwd})",
                "platform": system,
                "cwd": cwd
            }
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"打开终端失败: {str(e)}")
