/**
 * 获取所有客户端列表
 */
import { NextRequest, NextResponse } from 'next/server';
import { clientStorage } from '@/lib/storage';
import { buildProxyHeaders } from '@/lib/proxy';

async function checkClientStatus(client: any): Promise<'online' | 'offline'> {
  try {
    const axios = (await import('axios')).default;
    const headers = buildProxyHeaders(client);

    const response = await axios.get(
      `${client.url}/api/client/info`,
      { headers, timeout: 5000 } // 增加超时时间到5秒
    );
    
    if (response.status === 200) {
      return 'online';
    }
  } catch (error: any) {
    // 记录详细的错误信息用于调试
    const errorMsg = error.response?.status === 401 
      ? 'API Key 验证失败' 
      : error.response?.status === 502 
      ? '网关错误（ngrok 隧道可能断开）'
      : error.code === 'ECONNREFUSED'
      ? '连接被拒绝'
      : error.code === 'ETIMEDOUT'
      ? '连接超时'
      : error.message || '未知错误';
    
    console.log(`客户端 ${client.name} (${client.id}) 状态检查失败: ${errorMsg}`);
  }
  return 'offline';
}

export async function GET(request: NextRequest) {
  try {
    // 获取所有客户端（包括离线的）
    const clients = clientStorage.getAllClients();
    
    // 为了性能，只检查部分客户端的状态
    // 检查最近10分钟内没有活跃的客户端状态
    const now = Date.now();
    const checkPromises = clients.map(async (client) => {
      const lastSeen = new Date(client.lastSeen).getTime();
      const timeSinceLastSeen = now - lastSeen;
      
      // 如果超过5分钟没有活跃，检查一次状态
      // 或者如果当前状态是在线，也检查一下（可能已经断线）
      // 注意：如果客户端最近有心跳（1分钟内），信任心跳状态，不主动检查
      const recentHeartbeat = timeSinceLastSeen < 60 * 1000; // 1分钟内有心跳
      if (!recentHeartbeat && (timeSinceLastSeen > 5 * 60 * 1000 || client.status === 'online')) {
        try {
          const status = await checkClientStatus(client);
          if (status !== client.status) {
            clientStorage.updateClientStatus(client.id, status);
            return { ...client, status };
          }
        } catch {
          // 检查失败，保持原状态
        }
      }
      return client;
    });
    
    // 并行检查，但设置超时避免阻塞太久
    const clientsWithStatus = await Promise.all(
      checkPromises.map(p => Promise.race([
        p,
        new Promise(resolve => setTimeout(() => resolve(null), 2000))
      ]))
    ).then(results => results.filter(r => r !== null) as typeof clients);
    
    // 按状态排序：在线在前，离线在后；然后按最后活跃时间排序
    const sortedClients = clientsWithStatus.sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'online' ? -1 : 1;
      }
      return new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime();
    });
    
    return NextResponse.json({
      success: true,
      clients: sortedClients,
      count: sortedClients.length,
    });
  } catch (error: any) {
    console.error('获取客户端列表失败:', error);
    // 即使检查失败，也返回已保存的客户端列表
    try {
      const clients = clientStorage.getAllClients();
      return NextResponse.json({
        success: true,
        clients,
        count: clients.length,
      });
    } catch {
      return NextResponse.json(
        { success: false, error: error.message || '获取失败' },
        { status: 500 }
      );
    }
  }
}
