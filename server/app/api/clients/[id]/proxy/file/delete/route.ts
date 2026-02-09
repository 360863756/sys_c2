/**
 * 代理：删除客户端文件
 */
import { NextRequest, NextResponse } from 'next/server';
import { clientStorage } from '@/lib/storage';
import { buildProxyHeaders, handleProxyError } from '@/lib/proxy';

export async function DELETE(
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

    const { searchParams } = new URL(request.url);
    const path = searchParams.get('path');

    if (!path) {
      return NextResponse.json(
        { success: false, error: '缺少参数: path' },
        { status: 400 }
      );
    }

    const axios = (await import('axios')).default;
    const headers = buildProxyHeaders(client);

    const response = await axios.delete(
      `${client.url}/api/file/delete`,
      { params: { path }, headers, timeout: 30000 }
    );

    return NextResponse.json(response.data);
  } catch (error: any) {
    const client = clientStorage.getClient(params.id);
    const errorResponse = handleProxyError(error, client, params.id);
    return NextResponse.json(errorResponse, { status: 502 });
  }
}
