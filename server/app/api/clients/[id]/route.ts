/**
 * 获取/删除单个客户端
 */
import { NextRequest, NextResponse } from 'next/server';
import { clientStorage } from '@/lib/storage';
import { buildProxyHeaders } from '@/lib/proxy';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const client = clientStorage.getClient(params.id);
    
    if (!client) {
      return NextResponse.json(
        { success: false, error: '客户端不存在' },
        { status: 404 }
      );
    }

    // 检查客户端最后活跃时间
    const lastSeen = new Date(client.lastSeen).getTime();
    const now = Date.now();
    const timeSinceLastSeen = now - lastSeen;
    const recentHeartbeat = timeSinceLastSeen < 60 * 1000; // 1分钟内有心跳

    // 如果最近有心跳，信任心跳状态，不主动检查（避免频繁检查导致误判）
    // 只有在超过2分钟没有心跳时才主动检查
    if (!recentHeartbeat && timeSinceLastSeen > 2 * 60 * 1000) {
      try {
        const axios = (await import('axios')).default;
        const headers = buildProxyHeaders(client);

        const response = await axios.get(
          `${client.url}/api/client/info`,
          { headers, timeout: 5000 }
        );
        
        if (response.status === 200 && response.data) {
          client.status = 'online';
          client.lastSeen = new Date().toISOString();
          // 保存客户端详细信息
          client.info = response.data;
          clientStorage.updateClientStatus(params.id, 'online');
        }
      } catch (error: any) {
        // 只有在确实无法连接时才标记为离线
        // 如果只是超时或临时错误，保持当前状态
        const errorCode = error.response?.status || error.code;
        if (errorCode === 401 || errorCode === 'ECONNREFUSED') {
          client.status = 'offline';
          clientStorage.updateClientStatus(params.id, 'offline');
          console.log(`客户端 ${client.name} (${params.id}) 状态检查失败，标记为离线: ${errorCode}`);
        } else {
          // 502 或其他临时错误，可能是 ngrok 隧道问题，不立即标记为离线
          console.log(`客户端 ${client.name} (${params.id}) 状态检查失败，但保持当前状态: ${errorCode || error.message}`);
        }
      }
    } else if (recentHeartbeat && client.status === 'offline') {
      // 如果有心跳但状态是离线，更新为在线
      clientStorage.updateClientStatus(params.id, 'online');
      client.status = 'online';
    }

    return NextResponse.json({
      success: true,
      client,
    });
  } catch (error: any) {
    console.error('获取客户端信息失败:', error);
    return NextResponse.json(
      { success: false, error: error.message || '获取失败' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    clientStorage.deleteClient(params.id);
    return NextResponse.json({
      success: true,
      message: '客户端已删除',
    });
  } catch (error: any) {
    console.error('删除客户端失败:', error);
    return NextResponse.json(
      { success: false, error: error.message || '删除失败' },
      { status: 500 }
    );
  }
}
