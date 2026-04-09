// 简易内存向量存储 - 可替换为 Qdrant/Pinecone
// 使用 globalThis 确保在 Next.js API 路由之间共享状态

export interface VectorDocument {
  id: string;
  name: string;
  content: string;
  embedding: number[];
  chunks: number;
  metadata: {
    type: string;
    size: string;
    uploadedAt: string;
  };
}

// 使用 globalThis 在 API 路由之间共享存储
// 这在开发模式下也有效，因为 Node.js 进程是持续的
const globalStore = globalThis as unknown as {
  __vectorStore?: Map<string, VectorDocument>;
};

// 初始化全局存储
if (!globalStore.__vectorStore) {
  console.log('[VectorStore] 初始化全局存储');
  globalStore.__vectorStore = new Map<string, VectorDocument>();
}

const vectorStore = globalStore.__vectorStore;

// 文本分块
export function chunkText(text: string, chunkSize: number = 500, overlap: number = 50): string[] {
  const chunks: string[] = [];
  const sentences = text.match(/[^。！？.!?]+[。！？.!?]+/g) || [text];
  
  let currentChunk = '';
  for (const sentence of sentences) {
    if ((currentChunk + sentence).length > chunkSize) {
      if (currentChunk) {
        chunks.push(currentChunk.trim());
        // 保留重叠部分
        const words = currentChunk.split('');
        currentChunk = words.slice(-overlap).join('') + sentence;
      } else {
        chunks.push(sentence.trim());
        currentChunk = '';
      }
    } else {
      currentChunk += sentence;
    }
  }
  
  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }
  
  return chunks.filter(chunk => chunk.length > 20);
}

// 计算余弦相似度
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    console.error(`[Vector] 维度不匹配: ${a.length} vs ${b.length}`);
    throw new Error(`Vectors must have the same length: ${a.length} vs ${b.length}`);
  }
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  if (normA === 0 || normB === 0) return 0;
  
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// 添加文档到向量存储
export function addDocument(doc: VectorDocument): void {
  console.log(`[VectorStore] 添加文档: ${doc.name}, ID: ${doc.id}`);
  vectorStore.set(doc.id, doc);
  console.log(`[VectorStore] 当前存储文档数: ${vectorStore.size}`);
}

// 获取所有文档
export function getAllDocuments(): VectorDocument[] {
  console.log(`[VectorStore] 获取所有文档, 数量: ${vectorStore.size}`);
  return Array.from(vectorStore.values());
}

// 删除文档
export function deleteDocument(id: string): boolean {
  console.log(`[VectorStore] 删除文档: ${id}`);
  return vectorStore.delete(id);
}

// 相似度搜索
export function similaritySearch(
  queryEmbedding: number[],
  topK: number = 3,
  threshold: number = 0.5
): Array<{ doc: VectorDocument; score: number }> {
  const results: Array<{ doc: VectorDocument; score: number }> = [];
  
  for (const doc of vectorStore.values()) {
    // 跳过维度不匹配的文档（兼容旧数据）
    if (doc.embedding.length !== queryEmbedding.length) {
      console.log(`[VectorStore] 跳过维度不匹配的文档: ${doc.name} (${doc.embedding.length} vs ${queryEmbedding.length})`);
      continue;
    }
    
    const score = cosineSimilarity(queryEmbedding, doc.embedding);
    if (score >= threshold) {
      results.push({ doc, score });
    }
  }
  
  // 按相似度排序
  results.sort((a, b) => b.score - a.score);
  
  return results.slice(0, topK);
}

// 获取存储统计
export function getStats(): { count: number; chunks: number } {
  return {
    count: vectorStore.size,
    chunks: vectorStore.size,
  };
}

// 清空存储（用于测试）
export function clearStore(): void {
  console.log('[VectorStore] 清空存储');
  vectorStore.clear();
}
