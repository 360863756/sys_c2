/**
 * 客户端心跳 API
 */
import { NextRequest, NextResponse } from 'next/server';
import { clientStorage } from '@/lib/storage';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    clientStorage.updateClientStatus(params.id, 'online');
    return NextResponse.json({
      success: true,
      message: '心跳接收成功',
    });
  } catch (error: any) {
    console.error('心跳处理失败:', error);
    return NextResponse.json(
      { success: false, error: error.message || '处理失败' },
      { status: 500 }
    );
  }
}
