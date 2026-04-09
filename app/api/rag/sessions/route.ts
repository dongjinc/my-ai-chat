import { NextRequest, NextResponse } from 'next/server';
import {
  createSession,
  getAllSessions,
  updateSession,
  deleteSession,
} from '@/app/lib/rag-sessions';
import { createVector } from '@/app/lib/embeddings';

// 获取所有会话
export async function GET() {
  try {
    console.log('[RAG API] 获取所有会话');
    const sessions = getAllSessions();
    
    return NextResponse.json({
      sessions: sessions.map(s => ({
        id: s.id,
        name: s.name,
        documentCount: s.documents.length,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      })),
    });
  } catch (error) {
    console.error('[RAG API] 获取会话错误:', error);
    return NextResponse.json(
      { error: '获取会话失败' },
      { status: 500 }
    );
  }
}

// 创建新会话
export async function POST(req: NextRequest) {
  try {
    const { name } = await req.json();
    console.log('[RAG API] 创建会话:', name);

    const session = createSession(name || '新会话');

    return NextResponse.json({
      session: {
        id: session.id,
        name: session.name,
        documentCount: 0,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      },
    });
  } catch (error) {
    console.error('[RAG API] 创建会话错误:', error);
    return NextResponse.json(
      { error: '创建会话失败' },
      { status: 500 }
    );
  }
}

// 更新会话
export async function PATCH(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { error: '缺少会话 ID' },
        { status: 400 }
      );
    }
    
    const updates = await req.json();
    console.log('[RAG API] 更新会话:', id, updates);
    
    const session = updateSession(id, updates);
    if (!session) {
      return NextResponse.json(
        { error: '会话不存在' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      session: {
        id: session.id,
        name: session.name,
        documentCount: session.documents.length,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      },
    });
  } catch (error) {
    console.error('[RAG API] 更新会话错误:', error);
    return NextResponse.json(
      { error: '更新会话失败' },
      { status: 500 }
    );
  }
}

// 删除会话
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { error: '缺少会话 ID' },
        { status: 400 }
      );
    }
    
    console.log('[RAG API] 删除会话:', id);
    const success = deleteSession(id);

    const vector = await createVector(id)
    
    await vector.deletePineByDocId(id)

    if (!success) {
      return NextResponse.json(
        { error: '会话不存在' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[RAG API] 删除会话错误:', error);
    return NextResponse.json(
      { error: '删除会话失败' },
      { status: 500 }
    );
  }
}
