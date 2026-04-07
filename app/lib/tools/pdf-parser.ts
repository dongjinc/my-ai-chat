import { z } from 'zod';

const LLAMA_CLOUD_API_URL = 'https://api.cloud.llamaindex.ai/api/v1';

interface LlamaCloudParseResult {
  markdown: string;
  text: string;
  metadata: {
    page_count: number;
    file_name: string;
  };
}

/**
 * 使用 LlamaCloud 解析 PDF
 * 需要设置 LLAMA_CLOUD_API_KEY 环境变量
 */
async function parsePDFWithLlamaCloud(
  base64Data: string,
  fileName: string
): Promise<LlamaCloudParseResult> {
  const apiKey = process.env.LLAMA_CLOUD_API_KEY;

  if (!apiKey) {
    throw new Error('LLAMA_CLOUD_API_KEY not configured');
  }

  console.log(`[LlamaCloud] 开始解析: ${fileName}`);

  // 从 base64 提取纯数据（去掉 data:application/pdf;base64, 前缀）
  const base64Content = base64Data.includes(',')
    ? base64Data.split(',')[1]
    : base64Data;

  // 转换为 Buffer
  const buffer = Buffer.from(base64Content, 'base64');

  // 1. 上传文件
  const uploadFormData = new FormData();
  const uint8Array = new Uint8Array(buffer);
  const blob = new Blob([uint8Array], { type: 'application/pdf' });
  uploadFormData.append('file', blob, fileName);

  console.log('[LlamaCloud] 上传文件...');
  const uploadRes = await fetch(`${LLAMA_CLOUD_API_URL}/parsing/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: uploadFormData,
  });

  if (!uploadRes.ok) {
    const error = await uploadRes.text();
    throw new Error(`上传失败: ${uploadRes.status} - ${error}`);
  }

  const { id: jobId } = await uploadRes.json();
  console.log(`[LlamaCloud] 上传成功，Job ID: ${jobId}`);

  // 2. 轮询等待解析完成
  let result: LlamaCloudParseResult | null = null;
  const maxAttempts = 60; // 最多等待 60 秒

  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const statusRes = await fetch(
      `${LLAMA_CLOUD_API_URL}/parsing/job/${jobId}`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      }
    );

    if (!statusRes.ok) continue;

    const status = await statusRes.json();
    console.log(`[LlamaCloud] 状态: ${status.status}`);

    if (status.status === 'SUCCESS') {
      // 3. 获取结果
      const resultRes = await fetch(
        `${LLAMA_CLOUD_API_URL}/parsing/job/${jobId}/result/markdown`,
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
          },
        }
      );

      if (resultRes.ok) {
        const data = await resultRes.json();
        result = {
          markdown: data.markdown || data.text || '',
          text: data.text || '',
          metadata: status.metadata || { page_count: 0, file_name: fileName },
        };
        break;
      }
    } else if (status.status === 'ERROR') {
      throw new Error('解析失败: ' + status.error_message);
    }
  }

  if (!result) {
    throw new Error('解析超时');
  }

  console.log(`[LlamaCloud] 解析完成，页数: ${result.metadata.page_count}`);
  console.log(`[LlamaCloud] Markdown 长度: ${result.markdown.length}`);

  return result;
}

/**
 * PDF 解析工具 - 使用 LlamaCloud
 *
 * 将 PDF 文件解析为结构化的 Markdown 文本
 * 需要配置 LLAMA_CLOUD_API_KEY 环境变量
 */
export const pdfParserTool = {
  description: `解析 PDF 文件内容，提取文本和结构化信息。

使用场景：
- 用户上传了 PDF 文件需要分析
- 需要提取 PDF 中的文档内容
- 对 PDF 进行摘要、翻译或问答

功能特点：
- 支持多页 PDF 文档
- 保留文档结构（标题、列表、表格等）
- 返回 Markdown 格式的文本
- 支持中文 PDF

注意事项：
- 解析可能需要 10-30 秒，取决于文档页数
- 需要配置 LLAMA_CLOUD_API_KEY
- 仅支持 PDF 格式文件`,

  inputSchema: z.object({
    fileData: z
      .string()
      .describe(
        'PDF 文件的 Base64 编码数据（包含 data:application/pdf;base64, 前缀）'
      ),
    fileName: z
      .string()
      .describe('PDF 文件名，用于标识'),
  }),

  execute: async (args: { fileData: string; fileName: string }) => {
    const apiKey = process.env.LLAMA_CLOUD_API_KEY;

    if (!apiKey) {
      return {
        error:
          'PDF 解析服务未配置，请设置 LLAMA_CLOUD_API_KEY 环境变量。获取方式：1. 访问 https://cloud.llamaindex.ai/ 注册账号 2. 获取 API Key 3. 添加到 .env.local',
        fileName: args.fileName,
        content: '',
      };
    }

    try {
      console.log('[PDFParser] 开始解析:', args.fileName);

      const result = await parsePDFWithLlamaCloud(args.fileData, args.fileName);

      console.log('[PDFParser] 解析完成，页数:', result.metadata.page_count);

      // 截取前 10000 字符防止 token 超限
      const content = result.markdown || result.text || '';
      const truncatedContent =
        content.length > 10000 ? content.slice(0, 10000) + '\n\n...(内容已截断)' : content;

      return {
        success: true,
        fileName: result.metadata.file_name,
        pageCount: result.metadata.page_count,
        content: truncatedContent,
        originalLength: content.length,
        message: `PDF 解析完成，共 ${result.metadata.page_count} 页，提取了 ${content.length} 字符`,
      };
    } catch (error) {
      console.error('[PDFParser] 解析失败:', error);

      return {
        error:
          error instanceof Error ? error.message : 'PDF 解析过程中发生未知错误',
        fileName: args.fileName,
        content: '',
      };
    }
  },
};
