import { NextRequest, NextResponse } from "next/server";
import { streamText } from "ai";
import { createAlibaba } from "@ai-sdk/alibaba";
import { createVector, generateEmbedding } from "@/app/lib/embeddings";
import { cosineSimilarity } from "@/app/lib/vector-store";
import { getSession } from "@/app/lib/rag-sessions";

export const maxDuration = 60;

const alibaba = createAlibaba({
  baseURL: process.env.ALIBABA_BASE_URL,
  apiKey: process.env.ALIBABA_API_KEY,
});

// 构建 RAG 提示词
// 构建 RAG 提示词
function buildRagPrompt(
  query: string,
  contexts: string[],
  sources: string[],
): string {
  // 处理上下文内容（空数组则不展示该区块）
  const contextText = contexts.join("\n\n");
  const contextSection =
    contexts.length > 0
      ? `=== 参考文档内容 ===
${contextText}`
      : "";

  // 处理来源名称（空数组则不展示该区块）
  const sourceNames = sources.join(", ");
  const sourceSection =
    sources.length > 0
      ? `=== 参考文档来源 ===
${sourceNames}`
      : "";

  // 拼接所有非空的段落
  const sections = [
    "你是一个基于知识库的 AI 助手。请根据以下参考文档回答用户的问题。",
    sourceSection,
    contextSection,
    `=== 用户问题 ===
${query}`,
    `=== 回答要求 ===
1. 基于提供的参考文档内容回答
2. 如果有信息来源，请在回答末尾标注信息来源，格式：【来源：文档名】
3. 如果文档中没有相关信息，请明确说明"根据现有文档，我无法找到相关信息"
4. 回答应简洁、准确

请回答:`,
  ].filter((section) => section.trim() !== ""); // 过滤空段落

  return sections.join("\n\n");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { messages } = body;

    // 从 URL 参数或 body 中获取 sessionId
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId") || body.sessionId;

    console.log("[RAG] 收到的消息:", JSON.stringify(messages, null, 2));
    console.log("[RAG] 会话 ID:", sessionId);

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "消息格式不正确" }, { status: 400 });
    }

    if (!sessionId) {
      return NextResponse.json(
        { error: "请先选择或创建一个知识库会话" },
        { status: 400 },
      );
    }

    // 获取会话
    const session = getSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { error: "会话不存在，请刷新页面" },
        { status: 404 },
      );
    }

    // 获取最后一条用户消息作为查询
    const lastMessage = messages[messages.length - 1];
    let query = "";

    if (lastMessage.content) {
      query = lastMessage.content;
    } else if (lastMessage.text) {
      query = lastMessage.text;
    } else if (lastMessage.parts && Array.isArray(lastMessage.parts)) {
      query = lastMessage.parts
        .filter((part: any) => part.type === "text" || part.type === "input")
        .map((part: any) => part.text || part.value || "")
        .join("");
    }

    console.log(`[RAG] 提取的查询: "${query}"`);

    if (!query || query.trim() === "") {
      return NextResponse.json(
        { error: "查询内容为空，请检查消息格式" },
        { status: 400 },
      );
    }

    console.log(`[RAG] 用户查询: ${query.substring(0, 100)}...`);

    // // 检查会话中是否有文档
    const allDocs = session.documents;
    console.log(`[RAG] 会话 ${sessionId} 中文档数: ${allDocs.length}`);

    // // 打印所有文档信息用于调试
    // allDocs.forEach((doc, i) => {
    //   console.log(`[RAG] 文档 ${i + 1}: ${doc.name}, 内容长度: ${doc.content.length}, 向量维度: ${doc.embedding.length}`);
    //   console.log(`[RAG] 文档 ${i + 1} 内容预览: ${doc.content.substring(0, 200)}...`);
    // });

    if (allDocs.length === 0) {
      // 没有文档时提示用户
      const result = streamText({
        model: alibaba("qwen-plus"),
        messages: [
          {
            role: "system",
            content: "你是知识库 AI 助手。当前知识库中没有文档。",
          },
          { role: "user", content: query },
        ],
      });

      return result.toUIMessageStreamResponse();
    }

    // 生成查询的嵌入向量
    const vector = await createVector(sessionId);

    console.log("[RAG] 生成查询向量...");
    const queryEmbedding = await vector.generateQuestionVector(query);
    console.log(`[RAG] 查询向量维度: ${queryEmbedding.length}`);
    // 检索相关文档
    console.log("[RAG] 检索相关文档...");
    const { searchText, references } = await vector.query(queryEmbedding);

    // 构建增强提示词
    const enhancedPrompt = buildRagPrompt(query, searchText, references);

    console.log("[RAG] 上下文来源:", references);
    console.log("[RAG] 提示词长度:", enhancedPrompt.length);
    console.log("[RAG] 提示词内容预览:\n", enhancedPrompt.substring(0, 1000));

    console.log("[RAG] 调用 LLM 生成回答...");

    // 流式生成回答
    const result = streamText({
      model: alibaba("qwen-plus"),
      messages: [
        {
          role: "system",
          content: `你是知识库 AI 助手。回答问题时请注意：
    1. 优先基于提供的参考文档回答
    2. 标注信息来源
    3. 如果不确定，请诚实地说明
    4. 保持专业、友好的语气`,
        },
        { role: "user", content: enhancedPrompt },
      ],
    });

    // 返回流式响应
    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("[RAG] 聊天处理错误:", error);
    return NextResponse.json(
      { error: "处理请求时出错: " + (error as Error).message },
      { status: 500 },
    );
  }
}
