'use client';

import { useEffect, useRef, useState } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';

interface XTerminalProps {
  clientId: string;
  clientUrl: string;
  onExecuteCommand?: (command: string, cwd: string) => Promise<any>;
}

export default function XTerminal({ clientId, clientUrl, onExecuteCommand }: XTerminalProps) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const terminalInstanceRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const [currentPath, setCurrentPath] = useState('.');
  const commandBufferRef = useRef<string>('');
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const currentPathRef = useRef<string>('.');

  useEffect(() => {
    if (!terminalRef.current) return;

    // 初始化终端
    const terminal = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'Consolas, "Courier New", monospace',
      convertEol: true, // 自动将 \n 转换为 \r\n
      theme: {
        background: '#1e1e1e',
        foreground: '#d4d4d4',
        cursor: '#aeafad',
        selection: '#3a3d41',
        black: '#000000',
        red: '#cd3131',
        green: '#0dbc79',
        yellow: '#e5e510',
        blue: '#2472c8',
        magenta: '#bc3fbc',
        cyan: '#11a8cd',
        white: '#e5e5e5',
        brightBlack: '#666666',
        brightRed: '#f14c4c',
        brightGreen: '#23d18b',
        brightYellow: '#f5f543',
        brightBlue: '#3b8eea',
        brightMagenta: '#d670d6',
        brightCyan: '#29b8db',
        brightWhite: '#e5e5e5',
      },
    });

    const fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);
    terminal.open(terminalRef.current);
    fitAddon.fit();

    terminalInstanceRef.current = terminal;
    fitAddonRef.current = fitAddon;

    // 显示欢迎信息和提示符
    terminal.writeln('Welcome to C2 Terminal');
    terminal.writeln('Type commands and press Enter to execute.');
    terminal.writeln('Use arrow keys to navigate command history.');
    terminal.writeln('');
    writePrompt(terminal, currentPathRef.current);

    // 处理用户输入
    terminal.onData(async (data) => {
      const terminal = terminalInstanceRef.current!;
      const char = data;

      if (char === '\r' || char === '\n') {
        // 回车执行命令
        terminal.write('\r\n');
        const command = commandBufferRef.current.trim();
        
        if (command) {
          // 添加到历史记录
          historyRef.current.push(command);
          historyIndexRef.current = historyRef.current.length;

          // 处理特殊命令
          if (command === 'clear' || command === 'cls') {
            terminal.clear();
            writePrompt(terminal, currentPath);
            commandBufferRef.current = '';
            return;
          }

          if (command.startsWith('cd ')) {
            const newPath = command.substring(3).trim() || '.';
            currentPathRef.current = newPath;
            setCurrentPath(newPath);
            writePrompt(terminal, newPath);
            commandBufferRef.current = '';
            return;
          }

          // 执行命令
          if (onExecuteCommand) {
            try {
              const result = await onExecuteCommand(command, currentPathRef.current);
              
              // 更新工作目录（如果命令返回了新的 cwd）
              if (result.cwd && result.cwd !== currentPathRef.current) {
                currentPathRef.current = result.cwd;
                setCurrentPath(result.cwd);
              }
              
              if (result.stdout) {
                // 规范化输出：确保换行符正确
                let output = result.stdout;
                // 统一换行符为 \n（xterm 的 convertEol 会自动转换为 \r\n）
                output = output.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
                // 如果输出不以换行符结尾，添加一个
                if (!output.endsWith('\n')) {
                  output += '\n';
                }
                // 写入终端（xterm 的 convertEol 选项会自动处理换行）
                terminal.write(output);
              }
              
              if (result.stderr) {
                // 规范化错误输出
                let errorOutput = result.stderr;
                errorOutput = errorOutput.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
                if (!errorOutput.endsWith('\n')) {
                  errorOutput += '\n';
                }
                terminal.write(`\x1b[31m${errorOutput}\x1b[0m`);
              }

              if (result.return_code !== undefined && result.return_code !== 0) {
                terminal.write(`\x1b[31m[Exit code: ${result.return_code}]\x1b[0m\r\n`);
              }
            } catch (error: any) {
              terminal.write(`\x1b[31mError: ${error.message || 'Command execution failed'}\x1b[0m\r\n`);
            }
          } else {
            terminal.write(`\x1b[33mCommand execution handler not available\x1b[0m\r\n`);
          }
        }

        writePrompt(terminal, currentPathRef.current);
        commandBufferRef.current = '';
      } else if (char === '\x7f' || char === '\b') {
        // 退格删除
        if (commandBufferRef.current.length > 0) {
          commandBufferRef.current = commandBufferRef.current.slice(0, -1);
          terminal.write('\b \b');
        }
      } else if (char === '\x1b[A') {
        // 上箭头 - 历史记录
        if (historyIndexRef.current > 0) {
          historyIndexRef.current--;
          commandBufferRef.current = historyRef.current[historyIndexRef.current];
          terminal.write('\r\x1b[K');
          writePrompt(terminal, currentPath);
          terminal.write(commandBufferRef.current);
        }
      } else if (char === '\x1b[B') {
        // 下箭头 - 历史记录
        if (historyIndexRef.current < historyRef.current.length - 1) {
          historyIndexRef.current++;
          commandBufferRef.current = historyRef.current[historyIndexRef.current];
          terminal.write('\r\x1b[K');
          writePrompt(terminal, currentPath);
          terminal.write(commandBufferRef.current);
        } else {
          historyIndexRef.current = historyRef.current.length;
          commandBufferRef.current = '';
          terminal.write('\r\x1b[K');
          writePrompt(terminal, currentPath);
        }
      } else if (char >= ' ') {
        // 普通字符
        commandBufferRef.current += char;
        terminal.write(char);
      }
    });

    // 窗口大小改变时调整终端大小
    const handleResize = () => {
      fitAddon.fit();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      terminal.dispose();
    };
  }, [clientId, clientUrl]);

  const writePrompt = (terminal: Terminal, path: string) => {
    terminal.write(`\x1b[32muser@client\x1b[0m:\x1b[34m${path}\x1b[0m$ `);
  };

  return (
    <div
      ref={terminalRef}
      style={{
        width: '100%',
        height: '600px',
        backgroundColor: '#1e1e1e',
        padding: '8px',
        borderRadius: '4px',
      }}
    />
  );
}
