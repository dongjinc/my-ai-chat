import { NextRequest, NextResponse } from "next/server";
import { parseDocument } from "@/app/lib/document-parser";
import { createVector, generateEmbedding } from "@/app/lib/embeddings";
import { addDocumentToSession, getSession } from "@/app/lib/rag-sessions";
import { VectorDocument } from "@/app/lib/vector-store";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

export const maxDuration = 60;

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 100,
  chunkOverlap: 10,
});

export async function POST(req: NextRequest) {
  try {
    console.log("[RAG] 开始处理上传请求");

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const sessionId = formData.get("sessionId") as string;

    if (!file) {
      console.log("[RAG] 错误: 未找到文件");
      return NextResponse.json({ error: "未找到文件" }, { status: 400 });
    }

    if (!sessionId) {
      console.log("[RAG] 错误: 未指定会话 ID");
      return NextResponse.json(
        { error: "请先选择或创建一个知识库会话" },
        { status: 400 },
      );
    }

    // 检查会话是否存在
    const session = getSession(sessionId);
    if (!session) {
      console.log(`[RAG] 错误: 会话不存在 ${sessionId}`);
      return NextResponse.json(
        { error: "会话不存在，请刷新页面" },
        { status: 404 },
      );
    }

    console.log(
      `[RAG] 收到文件: ${file.name}, 类型: ${file.type}, 大小: ${file.size}, 会话: ${sessionId}`,
    );

    // 检查文件类型
    const allowedTypes = [
      "text/plain",
      "text/markdown",
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    const fileExt = file.name.split(".").pop()?.toLowerCase();
    const isAllowed =
      allowedTypes.includes(file.type) ||
      ["txt", "md", "pdf", "doc", "docx"].includes(fileExt || "");

    if (!isAllowed) {
      return NextResponse.json(
        { error: `不支持的文件类型: ${file.type}` },
        { status: 400 },
      );
    }

    // 读取文件内容
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 解析文档
    console.log(
      `[RAG] 解析文件: ${file.name}, 扩展名: ${fileExt}, MIME: ${file.type}`,
    );

    //   const documentContent: string = `
    //   【星火科技 2026 年度员工福利与休假制度】

    //   第一章：总则
    //   为了保障员工的合法权益，提升员工的归属感，特制定本制度。本制度适用于公司全体正式员工。

    //   第二章：带薪年假
    //   公司的年假制度：入职满一年可享受 7 天带薪年假，且额外赠送 1 天生日假！
    //   年假需提前在 OA 系统中向部门主管申请，并在当年 12 月 31 日前休完，不可跨年累计。

    //   第三章：医疗与健康
    //   公司为全员购买最高保额 100 万元的补充商业医疗保险。
    //   每年 10 月份，公司统一组织全员前往三甲医院进行年度深度体检，体检费用由公司全额承担。
    //   如有心理咨询需求，可匿名拨打公司的 EAP 员工帮助热线：400-888-9999。

    //   第四章：办公设备报销
    //   每位研发及设计岗位的员工，每三年可享有 15000 元的电脑购置补贴。
    //   购买设备后，需凭正规增值税发票，经直属领导和财务部审批后，于次月工资中一并发放。
    // `;
    let content: string;
    /** 解析文档 */
    try {
      content = await parseDocument(buffer, file.type, file.name);
      console.log(`[RAG] 解析完成，内容长度: ${content.length}`);
    } catch (parseError) {
      console.error(`[RAG] 解析失败:`, parseError);
      return NextResponse.json(
        { error: (parseError as Error).message },
        { status: 400 },
      );
    }

    /** 切块 */
    const chunks = await splitter.splitText(content);
    console.log(chunks, "ddd");
    console.log(`   ✂️ 文本已重新切分为 ${chunks.length} 个分块。`);

    const vector = await createVector(sessionId);
    /** 文档Id */
    const docId = Date.now().toString();
    const size = `${(file.size / 1024).toFixed(1)} KB`;
    const type = (
      fileExt ||
      file.type.split("/").pop() ||
      "unknown"
    ).toUpperCase();
    await vector.upsert(chunks, { docId, sessionId, fileName: file.name });

    /**
     * 会话 sessionId
     * documents: [文档id]
     * 会话 sessionId 当作 namespace
     * 文档id
     */

    /**  */

    // if (!content || content.length < 10) {
    //   console.log(`[RAG] 错误: 内容太短 (${content?.length})`);
    //   return NextResponse.json(
    //     { error: '无法解析文件内容或文件为空' },
    //     { status: 400 }
    //   );
    // }

    // // 文本分块
    // console.log(`[RAG] 文本分块，原始长度: ${content.length}`);

    // // 简单分块：按段落或固定长度
    // const chunks: string[] = [];
    // const chunkSize = 800;
    // for (let i = 0; i < content.length; i += chunkSize) {
    //   chunks.push(content.slice(i, i + chunkSize));
    // }

    // console.log(`[RAG] 生成 ${chunks.length} 个文本块`);

    // if (chunks.length === 0) {
    //   return NextResponse.json(
    //     { error: '文档内容过短，无法生成有效文本块' },
    //     { status: 400 }
    //   );
    // }

    // // 为每个块生成嵌入并存储
    // const docId = Date.now().toString();

    // // 只存储第一个块的嵌入作为文档代表（简化版）
    // console.log(`[RAG] 生成向量嵌入，文本块长度: ${chunks[0].length}`);
    // console.log(`[RAG] 文本块预览: ${chunks[0].substring(0, 100)}...`);

    // let embedding: number[];
    // try {
    //   embedding = await generateEmbedding(chunks[0]);
    //   console.log(`[RAG] 文档向量维度: ${embedding.length}`);
    // } catch (embedError) {
    //   console.error('[RAG] 嵌入生成失败:', embedError);
    //   return NextResponse.json(
    //     { error: '生成向量嵌入失败: ' + (embedError as Error).message },
    //     { status: 500 }
    //   );
    // }

    const doc: VectorDocument = {
      id: docId,
      name: file.name,
      content: content, // 存储完整内容
      embedding: [],
      chunks: chunks.length,
      metadata: {
        type,
        size,
        uploadedAt: new Date().toISOString(),
      },
    };

    // 添加到会话
    console.log(`[RAG] 准备存储文档到会话 ${sessionId}...`);
    const added = addDocumentToSession(sessionId, doc);

    if (!added) {
      return NextResponse.json(
        { error: '添加文档到会话失败' },
        { status: 500 }
      );
    }

    console.log(`[RAG] 文档已存储成功: ${file.name}, ID: ${docId}，SessionId: ${sessionId}`);

    return NextResponse.json({
      success: true,
      document: {
        id: docId,
        name: file.name,
        type,
        size,
        chunks: chunks.length,
        uploadedAt: doc.metadata.uploadedAt,
      },
    });
  } catch (error) {
    console.error("[RAG] 上传处理错误:", error);
    return NextResponse.json(
      { error: "处理文件时出错: " + (error as Error).message },
      { status: 500 },
    );
  }
}
