import { z } from 'zod';

/**
 * Tavily 搜索 API 响应类型
 */
interface TavilySearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
  raw_content?: string;
}

interface TavilySearchResponse {
  query: string;
  answer?: string;
  results: TavilySearchResult[];
  response_time: string;
}

/**
 * 网页搜索工具 - 使用 Tavily API
 * 
 * Tavily 是专为 AI 应用设计的搜索引擎，返回结构化的搜索结果和智能摘要
 * 官网: https://tavily.com
 * 
 * 免费额度：每月 1000 次调用
 */

/**
 * 执行网页搜索
 */
async function performSearch(
  apiKey: string,
  query: string,
  maxResults: number = 5
): Promise<TavilySearchResponse | null> {
  try {
    // 优化查询以增加中文结果概率
    // 如果查询包含中文字符，添加中文提示词
    const hasChinese = /[\u4e00-\u9fa5]/.test(query);
    const optimizedQuery = hasChinese
      ? `${query} (请优先返回中文结果)`
      : query;

    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        api_key: apiKey,
        query: optimizedQuery,
        search_depth: 'basic', // 'basic' 或 'advanced'
        include_answer: true,   // 包含 AI 生成的答案摘要
        max_results: maxResults,
        include_domains: [],    // 可指定域名白名单
        exclude_domains: [],    // 可指定域名黑名单
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `搜索请求失败: ${response.status} - ${errorData.detail || response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error('[WebSearch] 搜索错误:', error);
    throw error;
  }
}

/**
 * 格式化搜索结果为文本
 */
function formatSearchResults(data: TavilySearchResponse): string {
  const { query, answer, results } = data;

  let formatted = `搜索关键词: "${query}"\n\n`;

  if (answer) {
    formatted += `【智能摘要】\n${answer}\n\n`;
  }

  formatted += `【搜索结果】\n`;
  results.forEach((result, index) => {
    formatted += `${index + 1}. ${result.title}\n`;
    formatted += `   链接: ${result.url}\n`;
    formatted += `   摘要: ${result.content}\n\n`;
  });

  return formatted;
}

/**
 * 网页搜索工具定义
 */
export const webSearchTool = {
  description: `搜索互联网获取最新、最准确的信息。

使用场景：
- 询问最新新闻、事件
- 查询实时数据（股价、汇率、天气等）
- 需要验证的事实性信息
- 用户明确要求"搜索一下"、"查一下"

搜索优化：
- 用户用中文提问时，会自动优化搜索以获取中文结果
- 返回的摘要和答案会尽可能使用中文
- 优先返回中文网站的结果

注意事项：
- 搜索可能需要 2-5 秒
- 返回的结果包含标题、链接和摘要
- 优先使用高相关度(score > 0.7)的结果
- 可以引用多个来源综合回答`,

  inputSchema: z.object({
    query: z
      .string()
      .describe('搜索关键词。如果用户用中文提问，请使用中文关键词以获得更好的中文结果。例如: "2024年奥斯卡最佳影片"、"比特币当前价格"'),
  }),

  execute: async (args: { query: string }) => {
    const apiKey = process.env.TAVILY_API_KEY;

    console.log(args.query, 'args.query')

    if (!apiKey) {
      return {
        error: '搜索服务未配置，请设置 TAVILY_API_KEY 环境变量',
        query: args.query,
        results: [],
      };
    }

    try {
      console.log('[WebSearch] 开始搜索:', args.query);

      const searchData = await performSearch(apiKey, args.query, 5);

      if (!searchData || !searchData.results || searchData.results.length === 0) {
        return {
          error: '未找到相关搜索结果',
          query: args.query,
          results: [],
        };
      }

      console.log('[WebSearch] 搜索完成，找到', searchData.results.length, '条结果');

      // 如果 answer 是英文但查询是中文，提示 AI 自行翻译
      const hasChineseQuery = /[\u4e00-\u9fa5]/.test(args.query);
      let finalAnswer = searchData.answer;

      // 简单检测 answer 是否主要是英文
      if (hasChineseQuery && finalAnswer) {
        const englishCharCount = (finalAnswer.match(/[a-zA-Z]/g) || []).length;
        const totalCharCount = finalAnswer.length;
        const isMainlyEnglish = englishCharCount / totalCharCount > 0.5;

        if (isMainlyEnglish) {
          console.log('[WebSearch] 检测到答案主要是英文，建议 AI 翻译');
        }
      }

      // 格式化结果用于 AI 理解
      const formattedContent = formatSearchResults({
        ...searchData,
        answer: finalAnswer,
      });

      return {
        success: true,
        query: searchData.query,
        answer: searchData.answer,
        results: searchData.results.map(r => ({
          title: r.title,
          url: r.url,
          content: r.content,
          score: r.score,
        })),
        responseTime: searchData.response_time,
        formattedContent, // 格式化的文本供 AI 使用
        message: `搜索完成，找到 ${searchData.results.length} 条相关结果`,
      };
    } catch (error) {
      console.error('[WebSearch] 搜索失败:', error);

      return {
        error: error instanceof Error ? error.message : '搜索过程中发生未知错误',
        query: args.query,
        results: [],
      };
    }
  },
};

// 导出类型供前端使用
export type { TavilySearchResult, TavilySearchResponse };
