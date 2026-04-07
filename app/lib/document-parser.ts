// 文档解析工具
import { parsePDFWithLlamaCloud, isLlamaCloudAvailable } from './llama-cloud';

// 解析文本文件
export async function parseTextFile(buffer: Buffer): Promise<string> {
  return buffer.toString('utf-8');
}

// 使用 pdf-parse 解析 PDF
async function parsePDFWithLibrary(buffer: Buffer): Promise<string | null> {
  try {
    console.log('[PDF] 尝试使用 pdf-parse 库...');
    const pdfParse = require('pdf-parse');
    console.log('[PDF] pdf-parse 导入成功');
    
    const data = await pdfParse(buffer);
    console.log('[PDF] pdf-parse 解析成功，页数:', data.numpages, '文本长度:', data.text.length);
    
    // 检查结果是否包含乱码特征
    const hasGarbled = /[þÿø]/.test(data.text) || 
                       data.text.includes('漠橢') || 
                       data.text.includes('啟瑩');
    
    if (hasGarbled) {
      console.log('[PDF] 警告: pdf-parse 返回的内容是乱码');
      return null;
    }
    
    // 检查是否包含足够的中文或英文
    const hasChinese = /[\u4e00-\u9fa5]/.test(data.text);
    const hasEnglish = /[a-zA-Z]{3,}/.test(data.text);
    
    if (!hasChinese && !hasEnglish) {
      console.log('[PDF] 警告: 解析结果没有可读文本');
      return null;
    }
    
    console.log('[PDF] pdf-parse 结果预览:', data.text.substring(0, 200));
    return data.text;
  } catch (error) {
    console.error('[PDF] pdf-parse 解析失败:', error);
    return null;
  }
}

// PDF 文本提取
export async function parsePDF(buffer: Buffer, fileName: string = 'document.pdf'): Promise<string> {
  console.log('[PDF] 开始解析，文件大小:', buffer.length);
  
  // 方法 1: 优先使用 LlamaCloud（质量最高，支持 Markdown）
  if (isLlamaCloudAvailable()) {
    try {
      console.log('[PDF] 尝试使用 LlamaCloud 解析...');
      const llamaResult = await parsePDFWithLlamaCloud(buffer, fileName);
      if (llamaResult && llamaResult.length > 10) {
        console.log('[PDF] LlamaCloud 解析成功');
        return llamaResult;
      }
    } catch (error) {
      console.log('[PDF] LlamaCloud 解析失败:', (error as Error).message);
      // 继续尝试其他方法
    }
  } else {
    console.log('[PDF] LlamaCloud 未配置，跳过');
  }
  
  // 方法 2: 使用 pdf-parse 库
  const libraryResult = await parsePDFWithLibrary(buffer);
  if (libraryResult) {
    return libraryResult;
  }
  
  // 方法 3: 尝试从二进制中提取 UTF-16LE 中文（wkhtmltopdf 常用）
  const chineseChars: string[] = [];
  for (let i = 0; i < buffer.length - 1; i += 2) {
    const byte1 = buffer[i];
    const byte2 = buffer[i + 1];
    
    // UTF-16LE: 低字节在前，高字节在后
    if (byte2 >= 0x4e && byte2 <= 0x9f) {
      const charCode = byte1 | (byte2 << 8);
      if (charCode >= 0x4e00 && charCode <= 0x9fff) {
        chineseChars.push(String.fromCharCode(charCode));
      }
    }
  }
  
  if (chineseChars.length > 50) {
    console.log('[PDF] 从二进制提取 UTF-16LE 中文，字符数:', chineseChars.length);
    const result = chineseChars.join('');
    // 验证结果不是乱码
    if (!/^[\u4e00-\u9fa5]+$/.test(result)) {
      console.log('[PDF] 提取结果包含非中文字符，可能是乱码');
    } else {
      return result;
    }
  }
  
  // 方法 4: 扫描整个 buffer 找 UTF-16LE 编码
  const leChars: string[] = [];
  for (let i = 0; i < buffer.length - 1; i++) {
    const low = buffer[i];
    const high = buffer[i + 1];
    const charCode = low | (high << 8);
    if (charCode >= 0x4e00 && charCode <= 0x9fff) {
      leChars.push(String.fromCharCode(charCode));
    }
  }
  if (leChars.length > 50) {
    console.log('[PDF] 扫描提取 UTF-16LE 中文，字符数:', leChars.length);
    const result = leChars.join('');
    if (/^[\u4e00-\u9fa5\n\r\s]{100,}$/.test(result)) {
      return result;
    }
  }
  
  // 所有方法都失败，抛出错误而不是返回提示文本
  console.log('[PDF] 所有解析方法失败');
  throw new Error('PDF_UNPARSEABLE');
}

// Word 文档解析
export async function parseWord(buffer: Buffer): Promise<string> {
  // 检查是否是 DOCX (ZIP 格式)
  const isZip = buffer[0] === 0x50 && buffer[1] === 0x4B;
  
  if (!isZip) {
    throw new Error('DOC 格式需要安装专业解析库: pnpm add mammoth');
  }
  
  const content = buffer.toString('binary');
  
  // 提取 <w:t> 标签中的文本
  const textMatches = content.match(/<w:t[^>]*>([^<]{1,500})<\/w:t>/g);
  if (textMatches && textMatches.length > 0) {
    const texts = textMatches
      .map(m => m.replace(/<\/?w:t[^>]*>/g, ''))
      .filter(t => t.trim().length > 0 && !/^\d+$/.test(t));
    
    const result = texts.join(' ').trim();
    console.log('[Word] 提取到文本，长度:', result.length);
    if (result.length > 10) {
      return result.substring(0, 20000);
    }
  }
  
  throw new Error('无法解析 Word 文档');
}

// 通用解析入口
export async function parseDocument(
  buffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<string> {
  const ext = fileName.split('.').pop()?.toLowerCase();
  
  console.log(`[Parser] 解析文件: ${fileName}, 扩展名: ${ext}, MIME: ${mimeType}`);
  
  let result: string;
  
  try {
    if (ext === 'txt' || ext === 'md' || mimeType === 'text/plain' || mimeType === 'text/markdown') {
      result = await parseTextFile(buffer);
    } else if (ext === 'pdf' || mimeType === 'application/pdf') {
      result = await parsePDF(buffer, fileName);
    } else if (ext === 'docx' || ext === 'doc' || mimeType.includes('wordprocessingml')) {
      result = await parseWord(buffer);
    } else if (ext === 'json') {
      try {
        const json = JSON.parse(buffer.toString('utf-8'));
        result = JSON.stringify(json, null, 2);
      } catch {
        result = buffer.toString('utf-8');
      }
    } else {
      result = buffer.toString('utf-8').substring(0, 50000);
    }
    
    console.log(`[Parser] 解析完成，内容长度: ${result.length}`);
    console.log(`[Parser] 内容预览: ${result.substring(0, 300)}...`);
    
    return result;
  } catch (error) {
    // 如果是已知的解析错误，返回友好的提示
    if ((error as Error).message === 'PDF_UNPARSEABLE') {
      const llamaCloudHint = isLlamaCloudAvailable() 
        ? '' 
        : `\n\n方法4 - 使用 LlamaCloud（推荐，效果最好）：
1. 访问 https://cloud.llamaindex.ai/ 注册账号
2. 获取 API Key
3. 在 .env.local 中添加: LLAMA_CLOUD_API_KEY=your-key
4. 重新上传 PDF，会自动使用 LlamaCloud 解析`;
      
      throw new Error(`此 PDF 无法自动解析文本内容。

该 PDF 使用了特殊的编码方式。请使用以下方法之一：

方法1 - 使用 LlamaCloud（推荐，效果最好）：
配置 LLAMA_CLOUD_API_KEY 环境变量后，系统会自动使用 LlamaCloud 解析 PDF 为 Markdown${llamaCloudHint}

方法2 - 转换为 TXT：
1. 用 Adobe Acrobat Reader 打开 PDF
2. 文件 → 导出到 → 文本
3. 上传生成的 TXT 文件

方法3 - 直接复制粘贴：
1. 打开 PDF，选中所有文字（Ctrl+A）
2. 复制（Ctrl+C）
3. 新建记事本，粘贴（Ctrl+V）
4. 保存为 .txt 文件上传

方法4 - 使用在线 OCR：
1. 访问 https://web.baimiaoapp.com/
2. 上传 PDF 获取识别后的文本
3. 复制文本保存为 .txt 文件`);
    }
    throw error;
  }
}
