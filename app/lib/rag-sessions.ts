// RAG 多会话管理
// 每个会话有独立的文档集合

import { VectorDocument } from './vector-store';

export interface RAGSession {
  id: string;
  name: string;
  documents: VectorDocument[];
  createdAt: string;
  updatedAt: string;
}

// 使用 globalThis 在 API 路由之间共享状态
const globalStore = globalThis as unknown as {
  __ragSessions?: Map<string, RAGSession>;
};

if (!globalStore.__ragSessions) {
  console.log('[RAG Sessions] 初始化会话存储');
  globalStore.__ragSessions = new Map<string, RAGSession>();
}

const sessionsStore = globalStore.__ragSessions;

// 创建新会话
export function createSession(name: string): RAGSession {
  const session: RAGSession = {
    id: Date.now().toString(),
    name: name || '新会话',
    documents: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  sessionsStore.set(session.id, session);
  console.log(`[RAG Sessions] 创建会话: ${session.id}, 名称: ${session.name}`);
  return session;
}

// 获取会话
export function getSession(id: string): RAGSession | undefined {
  return sessionsStore.get(id);
}

// 获取所有会话
export function getAllSessions(): RAGSession[] {
  return Array.from(sessionsStore.values()).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

// 更新会话
export function updateSession(id: string, updates: Partial<RAGSession>): RAGSession | null {
  const session = sessionsStore.get(id);
  if (!session) return null;
  
  Object.assign(session, updates, { updatedAt: new Date().toISOString() });
  sessionsStore.set(id, session);
  return session;
}

// 删除会话
export function deleteSession(id: string): boolean {
  console.log(`[RAG Sessions] 删除会话: ${id}`);
  return sessionsStore.delete(id);
}

// 添加文档到会话
export function addDocumentToSession(sessionId: string, doc: VectorDocument): boolean {
  const session = sessionsStore.get(sessionId);
  if (!session) {
    console.log(`[RAG Sessions] 会话不存在: ${sessionId}`);
    return false;
  }
  
  session.documents.push(doc);
  session.updatedAt = new Date().toISOString();
  sessionsStore.set(sessionId, session);
  
  console.log(`[RAG Sessions] 文档添加到会话 ${sessionId}, 当前文档数: ${session.documents.length}`);
  return true;
}

// 从会话删除文档
export function removeDocumentFromSession(sessionId: string, docId: string): boolean {
  const session = sessionsStore.get(sessionId);
  if (!session) return false;
  
  const initialLength = session.documents.length;
  session.documents = session.documents.filter(d => d.id !== docId);
  
  if (session.documents.length < initialLength) {
    session.updatedAt = new Date().toISOString();
    sessionsStore.set(sessionId, session);
    console.log(`[RAG Sessions] 从会话 ${sessionId} 删除文档 ${docId}`);
    return true;
  }
  
  return false;
}

// 获取会话中的所有文档
export function getSessionDocuments(sessionId: string): VectorDocument[] {
  const session = sessionsStore.get(sessionId);
  return session?.documents || [];
}

// 获取会话统计
export function getSessionStats(sessionId: string): { count: number; chunks: number } {
  const docs = getSessionDocuments(sessionId);
  return {
    count: docs.length,
    chunks: docs.reduce((sum, d) => sum + d.content.split('\n\n---\n\n').length, 0),
  };
}
