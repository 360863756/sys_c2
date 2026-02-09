/**
 * 代理：列出客户端目录
 */
import { NextRequest, NextResponse } from 'next/server';
import { clientStorage } from '@/lib/storage';
import { buildProxyHeaders, handleProxyError } from '@/lib/proxy';

export async function POST(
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

    // 如果客户端标记为离线，先快速检查一次状态
    if (client.status === 'offline') {
      try {
        const axios = (await import('axios')).default;
        const headers = buildProxyHeaders(client);
        await axios.get(`${client.url}/api/client/info`, { 
          headers, 
          timeout: 3000 
        });
        // 如果能连接，更新状态
        clientStorage.updateClientStatus(params.id, 'online');
      } catch {
        // 确实离线，直接返回错误
        return NextResponse.json({
          success: false,
          error: '客户端当前离线',
          details: {
            status: 'offline',
            url: client.url,
            lastSeen: client.lastSeen,
          },
          suggestion: '请检查客户端服务是否运行，或等待客户端重新连接',
        }, { status: 503 });
      }
    }

    const body = await request.json();
    const { path } = body;

    const axios = (await import('axios')).default;
    const headers = buildProxyHeaders(client);

    // 记录请求详情用于调试
    console.log(`[代理请求] 客户端 ${client.name} (${params.id})`);
    console.log(`  目标 URL: ${client.url}/api/file/list`);
    console.log(`  Headers:`, JSON.stringify(headers, null, 2));
    console.log(`  请求数据:`, JSON.stringify({ path }, null, 2));

    const response = await axios.post(
      `${client.url}/api/file/list`,
      { path },
      { headers, timeout: 30000 }
    );
    
    console.log(`[代理请求成功] 状态码: ${response.status}`);

    // 请求成功，更新客户端状态
    clientStorage.updateClientStatus(params.id, 'online');

    return NextResponse.json(response.data);
  } catch (error: any) {
    const client = clientStorage.getClient(params.id);
    
    // 如果是连接错误，标记客户端为离线
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' || 
        (error.response && error.response.status === 502)) {
      if (client) {
        clientStorage.updateClientStatus(params.id, 'offline');
      }
    }
    
    const errorResponse = handleProxyError(error, client, params.id);
    return NextResponse.json(errorResponse, { status: 502 });
  }
}
