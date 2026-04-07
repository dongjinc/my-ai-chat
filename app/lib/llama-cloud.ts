// LlamaCloud PDF 解析服务
// 文档: https://docs.cloud.llamaindex.ai/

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
export async function parsePDFWithLlamaCloud(buffer: Buffer, fileName: string): Promise<string> {
  const apiKey = process.env.LLAMA_CLOUD_API_KEY;
  
  if (!apiKey) {
    console.log('[LlamaCloud] 未配置 API Key，跳过');
    throw new Error('LLAMA_CLOUD_API_KEY not configured');
  }
  
  console.log(`[LlamaCloud] 开始解析: ${fileName}`);
  
  try {
    // 1. 上传文件
    const uploadFormData = new FormData();
    // 将 Buffer 转为 Uint8Array 再创建 Blob
    const uint8Array = new Uint8Array(buffer);
    const blob = new Blob([uint8Array], { type: 'application/pdf' });
    uploadFormData.append('file', blob, fileName);
    
    console.log('[LlamaCloud] 上传文件...');
    const uploadRes = await fetch(`${LLAMA_CLOUD_API_URL}/parsing/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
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
    const maxAttempts = 30; // 最多等待 30 秒
    
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const statusRes = await fetch(`${LLAMA_CLOUD_API_URL}/parsing/job/${jobId}`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
      });
      
      if (!statusRes.ok) continue;
      
      const status = await statusRes.json();
      console.log(`[LlamaCloud] 状态: ${status.status}`);
      
      if (status.status === 'SUCCESS') {
        // 3. 获取结果
        const resultRes = await fetch(`${LLAMA_CLOUD_API_URL}/parsing/job/${jobId}/result/markdown`, {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
          },
        });
        
        if (resultRes.ok) {
          const data = await resultRes.json();
          console.log(data, status, 'ddd')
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
    
    // 返回 markdown 格式，保留文档结构
    return result.markdown || result.text || '';
    
  } catch (error) {
    console.error('[LlamaCloud] 解析错误:', error);
    throw error;
  }
}

/**
 * 检查 LlamaCloud 是否可用
 */
export function isLlamaCloudAvailable(): boolean {
  return !!process.env.LLAMA_CLOUD_API_KEY;
}
