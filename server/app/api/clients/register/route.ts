/**
 * 客户端注册 API
 */
import { NextRequest, NextResponse } from 'next/server';
import { clientStorage } from '@/lib/storage';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const {
      name,
      url,
      ip,
      port,
      connectionType,
      apiKey,
      platform,
    } = body;

    if (!name || !url) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数: name, url' },
        { status: 400 }
      );
    }

    const clientId = clientStorage.registerClient({
      name,
      url,
      ip,
      port,
      connectionType,
      apiKey,
      platform,
    });

    return NextResponse.json({
      success: true,
      message: '客户端注册成功',
      clientId,
    });
  } catch (error: any) {
    console.error('注册客户端失败:', error);
    return NextResponse.json(
      { success: false, error: error.message || '注册失败' },
      { status: 500 }
    );
  }
}
