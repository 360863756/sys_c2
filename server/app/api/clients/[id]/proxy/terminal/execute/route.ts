/**
 * 代理：执行客户端命令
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

    const body = await request.json();
    const { command, cwd, timeout } = body;

    const axios = (await import('axios')).default;
    const headers = buildProxyHeaders(client);

    const response = await axios.post(
      `${client.url}/api/terminal/execute`,
      { command, cwd, timeout: timeout || 30 },
      { headers, timeout: (timeout || 30) * 1000 + 5000 }
    );

    return NextResponse.json(response.data);
  } catch (error: any) {
    const client = clientStorage.getClient(params.id);
    const errorResponse = handleProxyError(error, client, params.id);
    return NextResponse.json(errorResponse, { status: 502 });
  }
}
