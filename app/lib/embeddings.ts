import { createOpenAI } from "@ai-sdk/openai";
import { Pinecone, RecordValues } from "@pinecone-database/pinecone";
import { embed } from "ai";

const alibaba = createOpenAI({
  apiKey: process.env.ALIBABA_API_KEY ?? "",
  baseURL: process.env.ALIBABA_BASE_URL,
});

// 生成文本嵌入
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    // 使用百炼的嵌入模型
    const apiUrl = process.env.ALIBABA_BASE_URL?.replace(/\/+$/, "");
    const response = await fetch(`${apiUrl}/embeddings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.ALIBABA_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "text-embedding-v2",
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
    console.error("[Embed] API 失败，使用本地嵌入:", error);
    // 如果 API 失败，使用简单的词袋模型作为 fallback
    return simpleEmbedding(text);
  }
}

// 标准向量维度（与百炼 text-embedding-v2 一致）
export const EMBEDDING_DIMENSION = 1536;

// 简单的本地嵌入（词袋模型）- 使用与 API 相同的维度
function simpleEmbedding(
  text: string,
  dim: number = EMBEDDING_DIMENSION,
): number[] {
  const vector = new Array(dim).fill(0);

  // 字符级 n-gram 特征
  const normalized = text.toLowerCase().replace(/\s+/g, "");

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
    return vector.map((v) => v / norm);
  }

  return vector;
}

const pc = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

/** 向量值 */
const INDEX_NAME = "d-yong-vector-index-w1";
/** 向量维度 */
const VECTOR_DIMENSION = 1024;
/** 设置最低分数阈值进行过滤！ */
const MIN_SCORE_THRESHOLD = 0.51;

export async function createVector(sessionId: string) {
  const existingIndexes = await pc.listIndexes();
  const indexExists = existingIndexes.indexes?.some(
    (idx) => idx.name === INDEX_NAME,
  );

  const index = pc.Index({ name: INDEX_NAME }).namespace(sessionId);

  if (!indexExists) {
    await pc.createIndex({
      name: INDEX_NAME,
      dimension: VECTOR_DIMENSION,
      metric: "dotproduct", // 余弦相似度
      spec: {
        serverless: { cloud: "aws", region: "us-east-1" }, // 免费版默认区域
      },
    });

    console.log("[Pinecone]:✅ 索引创建指令已发送！（首次创建可能需要等待几十秒）");
  }
  /** 生成稠密向量(Dense) && 入库 */
  interface IDenseRecordsOptions {
    sessionId: string;
    docId: string;
    fileName: string
  }
  const upsert = async (chunks: string[], options: IDenseRecordsOptions) => {
    const { sessionId, docId, fileName } = options;
    const denseEmbed = Promise.all(
      chunks.map(async (text, index) => {
        return embed({
          model: alibaba.embeddingModel("text-embedding-v3"),
          value: text,
        }).then(({ embedding }) => {
          return {
            id: `${docId}_${index}`,
            values: embedding,
            metadata: {
              docId,
              sessionId,
              text,
              reference: fileName
            },
          };
        });
      }),
    );
    try {
      const records = await denseEmbed;
      console.log(`[Pinecone]:生成向量成功`);
      await index.upsert({ records });
      console.log(`[Pinecone]:向量入库成功 ！, 会话id:${sessionId}, 文档id:${docId}`);
    } catch (error) {
      console.log(error, "ddd");
      console.log("[Pinecone]:向量入库失败");
    }
  };

  /** 查询生成对应向量 */
  const queryNamespace = async (sessionId: string) => {
    return index.describeNamespace(sessionId);
  };

  /** 删除对应向量 */
  const deletePineByDocId = async (docId: string) => {
    await index.deleteMany({
      filter: {
        docId,
      },
    });
    console.log(`[Pinecone]:删除文档${docId}相关向量数据`);
  };

  /** 删除对应向量 */
  const deletePineBySessionId = async (sessionId: string) => {
    await index.deleteMany({
      filter: {
        sessionId,
      },
    });
    console.log(`[Pinecone]:删除会话${sessionId}相关向量数据`);
  };
  /** 生成问答向量 */
  const generateQuestionVector = async (userQuestion: string) => {
    return embed({
      model: alibaba.embeddingModel("text-embedding-v3"),
      value: userQuestion,
    }).then(({ embedding }) => embedding);
  };

  /** 检索问答向量 */
  const query = async (vector: RecordValues) => {
      const result = await index.query({
        vector,
        topK: 2,
        includeMetadata: true,
      }).then((res) => {
        return res.matches.filter(match => match.score !== undefined && match.score > MIN_SCORE_THRESHOLD)
      })
    return {
      searchText: result.map(it => it.metadata!.text) as string[],
      references: [...new Set(result.map(it => it.metadata!.reference) as string[])]
    }
  }

  return {
    query,
    upsert,
    queryNamespace,
    deletePineByDocId,
    deletePineBySessionId,
    generateQuestionVector,
  };
}
