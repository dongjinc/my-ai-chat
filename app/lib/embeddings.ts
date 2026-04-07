// 生成文本嵌入
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    // 使用百炼的嵌入模型
    const apiUrl = process.env.OPENAI_BASE_URL?.replace(/\/+$/, '');
    const response = await fetch(`${apiUrl}/embeddings`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.ALIBABA_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'text-embedding-v2',
        input: text.slice(0, 2000), // 限制长度
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Embedding API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log(`[Embed] API 返回向量维度: ${data.data[0].embedding.length}`);
    return data.data[0].embedding;
  } catch (error) {
    console.error('[Embed] API 失败，使用本地嵌入:', error);
    // 如果 API 失败，使用简单的词袋模型作为 fallback
    return simpleEmbedding(text);
  }
}

// 标准向量维度（与百炼 text-embedding-v2 一致）
export const EMBEDDING_DIMENSION = 1536;

// 简单的本地嵌入（词袋模型）- 使用与 API 相同的维度
function simpleEmbedding(text: string, dim: number = EMBEDDING_DIMENSION): number[] {
  const vector = new Array(dim).fill(0);
  
  // 字符级 n-gram 特征
  const normalized = text.toLowerCase().replace(/\s+/g, '');
  
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized.charCodeAt(i);
    // 使用多个哈希位置增加区分度
    for (let n = 0; n < 3; n++) {
      const idx = (char * (n + 1) + i) % dim;
      vector[idx] += 1 / (n + 1);
    }
  }
  
  // L2 归一化
  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0));
  if (norm > 0) {
    return vector.map(v => v / norm);
  }
  
  return vector;
}

// 批量生成嵌入
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  return Promise.all(texts.map(text => generateEmbedding(text)));
}
