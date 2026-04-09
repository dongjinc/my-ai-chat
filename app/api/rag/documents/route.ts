import { NextRequest, NextResponse } from 'next/server';
import { removeDocumentFromSession, getSession } from '@/app/lib/rag-sessions';
import { createVector } from '@/app/lib/embeddings';

// 获取会话中的文档列表
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId');
    
    if (!sessionId) {
      return NextResponse.json(
        { error: '缺少会话 ID' },
        { status: 400 }
      );
    }
    
    console.log(`[RAG] 获取会话 ${sessionId} 的文档列表`);
    
    const session = getSession(sessionId);

    if (!session) {
      return NextResponse.json(
        { error: '会话不存在' },
        { status: 404 }
      );
    }
    
    const docs = session.documents;
    const totalChunks = docs.reduce((sum, d) => sum + d.chunks, 0);

    return NextResponse.json({
      documents: docs.map(doc => ({
        id: doc.id,
        name: doc.name,
        type: doc.metadata.type,
        size: doc.metadata.size,
        chunks: doc.chunks,
        uploadedAt: doc.metadata.uploadedAt,
      })),
      stats: {
        count: docs.length,
        chunks: totalChunks,
      },
    });
  } catch (error) {
    console.error('[RAG] 获取文档列表错误:', error);
    return NextResponse.json(
      { error: '获取文档列表失败' },
      { status: 500 }
    );
  }
}

// 删除会话中的文档
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId');
    const docId = searchParams.get('id');
    

    if (!sessionId || !docId) {
      return NextResponse.json(
        { error: '缺少会话 ID 或文档 ID' },
        { status: 400 }
      );
    }

    console.log(`[RAG] 从会话 ${sessionId} 删除文档 ${docId}`);
    const success = removeDocumentFromSession(sessionId, docId);

    const vector = await createVector(sessionId!)

    await vector.deletePineByDocId(docId)

    if (!success) {
      return NextResponse.json(
        { error: '文档不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[RAG] 删除文档错误:', error);
    return NextResponse.json(
      { error: '删除文档失败' },
      { status: 500 }
    );
  }
}
