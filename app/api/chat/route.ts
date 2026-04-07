import { streamText, convertToModelMessages, stepCountIs } from 'ai';
import { createAlibaba } from '@ai-sdk/alibaba';
import { weatherTool } from '@/app/lib/tools/weather';
import { imageGeneratorTool } from '@/app/lib/tools/image-generator';
import { webSearchTool } from '@/app/lib/tools/web-search';

const alibaba = createAlibaba({
  apiKey: process.env.ALIBABA_API_KEY ?? '',
  baseURL: process.env.ALIBABA_BASE_URL
});

const LLAMA_CLOUD_API_URL = 'https://api.cloud.llamaindex.ai/api/v1';

// 使用 LlamaCloud 解析 PDF
async function parsePDFWithLlamaCloud(
  base64Data: string,
  fileName: string,
): Promise<{ markdown: string; pageCount: number }> {
  const apiKey = process.env.LLAMA_CLOUD_API_KEY;

  if (!apiKey) {
    throw new Error('LLAMA_CLOUD_API_KEY not configured');
  }

  // 从 base64 提取纯数据
  const base64Content = base64Data.includes(',')
    ? base64Data.split(',')[1]
    : base64Data;

  const buffer = Buffer.from(base64Content, 'base64');

  // 上传文件
  const uploadFormData = new FormData();
  const uint8Array = new Uint8Array(buffer);
  const blob = new Blob([uint8Array], { type: 'application/pdf' });
  uploadFormData.append('file', blob, fileName);

  const uploadRes = await fetch(`${LLAMA_CLOUD_API_URL}/parsing/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: uploadFormData,
  });

  if (!uploadRes.ok) {
    const error = await uploadRes.text();
    throw new Error(`上传失败: ${uploadRes.status} - ${error}`);
  }

  const { id: jobId } = await uploadRes.json();

  // 轮询等待解析
  const maxAttempts = 60;
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const statusRes = await fetch(
      `${LLAMA_CLOUD_API_URL}/parsing/job/${jobId}`,
      { headers: { Authorization: `Bearer ${apiKey}` } },
    );

    if (!statusRes.ok) continue;

    const status = await statusRes.json();

    if (status.status === 'SUCCESS') {
      const resultRes = await fetch(
        `${LLAMA_CLOUD_API_URL}/parsing/job/${jobId}/result/markdown`,
        { headers: { Authorization: `Bearer ${apiKey}` } },
      );

      if (resultRes.ok) {
        const data = await resultRes.json();
        return {
          markdown: data.markdown || data.text || '',
          pageCount: status.metadata?.page_count || 0,
        };
      }
    } else if (status.status === 'ERROR') {
      throw new Error('解析失败: ' + status.error_message);
    }
  }

  throw new Error('解析超时');
}

// 处理消息中的 PDF 文件，转换为文本
async function processPDFAttachments(messages: any[]): Promise<any[]> {
  const processedMessages = [];

  for (const message of messages) {
    if (message.role !== 'user' || !message.parts) {
      processedMessages.push(message);
      continue;
    }

    const newParts = [];
    let pdfContents: string[] = [];

    for (const part of message.parts) {
      // 处理 PDF 文件
      if (part.type === 'file' && part.mediaType === 'application/pdf') {
        try {
          const result = await parsePDFWithLlamaCloud(part.url, part.filename || 'document.pdf');
          // 截取前 15000 字符
          const content = result.markdown.length > 15000
            ? result.markdown.slice(0, 15000) + '\n\n...(内容已截断)'
            : result.markdown;
          pdfContents.push(`用户上传的文件名为：${part.filename}, 内容是${content}，一共${result.pageCount}页，请为用户解析这份文件`);
        } catch (error) {
          pdfContents.push(`用户上传的文件解析失败`);
        }
      }
      // 处理图片文件（保留）
      else if (part.type === 'file' && part.mediaType?.startsWith('image/')) {
        newParts.push(part);
      }
      // 其他 part 直接保留
      else {
        newParts.push(part);
      }
    }

    // 如果有 PDF 内容，找到文本 part 附加进去，或新建一个文本 part
    if (pdfContents.length > 0) {
      const textPartIndex = newParts.findIndex((p: any) => p.type === 'text');
      const pdfText = pdfContents.join('\n\n');

      if (textPartIndex >= 0) {
        // 附加到现有文本
        newParts[textPartIndex] = {
          ...newParts[textPartIndex],
          text: newParts[textPartIndex].text
            ? `${newParts[textPartIndex].text}\n\n${pdfText}`
            : pdfText,
        };
      } else {
        // 新建文本 part
        newParts.push({ type: 'text', text: pdfText });
      }
    }

    processedMessages.push({ ...message, parts: newParts });
  }

  return processedMessages;
}

// 自定义下载函数：支持解析 data: URL
async function customDownload(
  requests: { url: URL; mediaType?: string; isUrlSupportedByModel: boolean }[],
) {
  return Promise.all(
    requests.map(async (req) => {
      if (req.isUrlSupportedByModel) return null;

      const urlStr = req.url.toString();
      if (urlStr.startsWith('data:')) {
        const base64Match = urlStr.match(/^data:([^;]+);base64,(.+)$/);
        if (base64Match) {
          const mediaType = base64Match[1];
          const base64 = base64Match[2];
          const data = Buffer.from(base64, 'base64');
          return { data: new Uint8Array(data), mediaType };
        }
        const rawMatch = urlStr.match(/^data:([^,]+),(.+)$/);
        if (rawMatch) {
          const mediaType = rawMatch[1];
          const text = decodeURIComponent(rawMatch[2]);
          return { data: new TextEncoder().encode(text), mediaType };
        }
      }
      return null;
    }),
  );
}

export async function POST(req: Request) {
  const body = await req.json();
  let { messages } = body;

  // 获取深度思考模式状态
  const deepThinking = body.metadata?.deepThinking ?? body.data?.deepThinking ?? false;
  const searchMode = body.metadata?.searchMode ?? body.data?.searchMode ?? false;

  // 处理 PDF 附件（在后端解析）
  messages = await processPDFAttachments(messages);
  console.log(messages, 'ddd')
  // 动态构建工具列表
  const tools: any = {
    weather: weatherTool,
    generateImage: imageGeneratorTool,
  };

  if (searchMode) {
    tools.webSearch = webSearchTool;
  }

  const stopWhen: any[] = [stepCountIs(10)];

  const result = streamText({
    model: alibaba('qwen3-omni-flash'),
    providerOptions: {
      alibaba: deepThinking
        ? { enableThinking: true, thinkingBudget: 4096 }
        : { enableThinking: false },
    },
    system: `你是一个智能助手，可以帮助用户解答问题。

工具使用规则：
1. 当你调用天气工具后，请不要生成任何额外的文本回复，直接结束对话。
2. 当你使用联网搜索工具时：
   - 请用中文总结搜索结果
   - 优先引用高相关度的中文来源
   - 如果搜索返回的是英文内容，请翻译为中文后再回答用户
3. 如果用户上传了 PDF 文件，文件内容已包含在消息中，请直接基于内容回答。`,

    messages: await convertToModelMessages(messages),
    tools,
    stopWhen,
    experimental_download: customDownload,
  });

  return result.toUIMessageStreamResponse();
}
