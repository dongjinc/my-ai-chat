import { z } from 'zod';

/**
 * 图像生成工具 - 使用阿里百炼万相模型 (wanx-v1)
 * 
 * 当用户要求画图、绘画、生成图片时使用此工具
 */

// 生成任务请求
interface ImageGenerationRequest {
  model: string;
  input: {
    prompt: string;
    negative_prompt?: string;
  };
  parameters: {
    size?: string;
    style?: string;
    n?: number;
  };
}

// 生成任务响应
interface ImageGenerationResponse {
  output?: {
    task_id: string;
    task_status: string;
  };
  request_id?: string;
}

// 任务查询响应
interface TaskStatusResponse {
  output?: {
    task_id: string;
    task_status: 'PENDING' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'UNKNOWN';
    results?: Array<{
      url: string;
      original_prompt?: string;
    }>;
    message?: string;
  };
  request_id?: string;
}

/**
 * 创建图像生成任务
 */
async function createImageGenerationTask(
  apiKey: string,
  prompt: string,
  style?: string,
  size: string = '1024*1024'
): Promise<string | null> {
  const requestBody: ImageGenerationRequest = {
    model: 'wanx-v1',
    input: {
      prompt,
      negative_prompt: 'low quality, blurry, distorted, deformed, ugly, bad anatomy',
    },
    parameters: {
      size,
      style: style || '<auto>',
      n: 1,
    },
  };

  const response = await fetch(
    'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis',
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-DashScope-Async': 'enable',
      },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`创建图像生成任务失败: ${response.status} - ${errorText}`);
  }

  const data: ImageGenerationResponse = await response.json();
  return data.output?.task_id || null;
}

/**
 * 查询任务状态
 */
async function getTaskStatus(apiKey: string, taskId: string): Promise<TaskStatusResponse> {
  const response = await fetch(
    `https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`,
    {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`查询任务状态失败: ${response.status}`);
  }

  return await response.json();
}

/**
 * 轮询等待任务完成
 */
async function waitForTaskCompletion(
  apiKey: string,
  taskId: string,
  maxAttempts: number = 30,
  intervalMs: number = 2000
): Promise<string | null> {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((resolve) => setTimeout(resolve, intervalMs));

    const statusData = await getTaskStatus(apiKey, taskId);
    const taskStatus = statusData.output?.task_status;

    console.log(`[ImageGen] 任务状态检查 ${i + 1}/${maxAttempts}: ${taskStatus}`);

    if (taskStatus === 'SUCCEEDED') {
      return statusData.output?.results?.[0]?.url || null;
    }

    if (taskStatus === 'FAILED') {
      throw new Error(`图像生成失败: ${statusData.output?.message || '未知错误'}`);
    }

    // PENDING 或 RUNNING 继续等待
  }

  throw new Error('图像生成超时，请稍后重试');
}

/**
 * 图像生成工具定义
 */
export const imageGeneratorTool = {
  description: `根据文本描述生成图片。当用户要求画图、绘画、生成图片、创建图像时使用此工具。

使用场景：
- "画一只猫"、"生成一张风景图"
- "帮我画一个logo"
- "创建一张产品宣传图"
- 任何涉及图像创作的请求

提示词技巧：
- 使用英文提示词效果更佳
- 描述要具体，包含主体、风格、背景、光线等细节
- 可选风格：3d cartoon(3D卡通)、anime(动漫)、oil painting(油画)、watercolor(水彩)、sketch(素描)、chinese painting(国画)、flat illustration(扁平插画)、photography(摄影)、portrait(人像)`,

  inputSchema: z.object({
    prompt: z
      .string()
      .describe('图片的详细描述，建议用英文。例如: "a cute cat sitting on a windowsill, sunlight, realistic photography"'),
    style: z
      .enum(['<auto>', '<3d cartoon>', '<anime>', '<oil painting>', '<watercolor>', '<sketch>', '<chinese painting>', '<flat illustration>', '<photography>', '<portrait>'])
      .optional()
      .describe('图片风格：<auto>(自动)、<photography>(摄影)、<anime>(动漫)、<oil painting>(油画)、<watercolor>(水彩)、<sketch>(素描)、<chinese painting>(国画)、<flat illustration>(扁平插画)、<3d cartoon>(3D卡通)、<portrait>(人像)'),
    size: z
      .enum(['1024*1024', '1280*720', '720*1280'])
      .optional()
      .describe('图片尺寸：1024*1024(方形)、1280*720(横屏)、720*1280(竖屏)，默认1024*1024'),
  }),

  execute: async (args: {
    prompt: string;
    style?: '<auto>' | '<3d cartoon>' | '<anime>' | '<oil painting>' | '<watercolor>' | '<sketch>' | '<chinese painting>' | '<flat illustration>' | '<photography>' | '<portrait>';
    size?: '1024*1024' | '1280*720' | '720*1280';
  }) => {
    const apiKey = process.env.ALIBABA_API_KEY;

    if (!apiKey) {
      return {
        error: '图像生成服务未配置，请设置 ALIBABA_API_KEY 环境变量',
        prompt: args.prompt,
      };
    }

    try {
      console.log('[ImageGen] 开始生成图像:', {
        prompt: args.prompt,
        style: args.style || '<auto>',
        size: args.size || '1024*1024'
      });

      // 创建任务
      const taskId = await createImageGenerationTask(
        apiKey,
        args.prompt,
        args.style,
        args.size
      );

      if (!taskId) {
        return {
          error: '创建图像生成任务失败，未能获取任务ID',
          prompt: args.prompt,
        };
      }

      console.log('[ImageGen] 任务创建成功:', taskId);

      // 等待任务完成
      const imageUrl = await waitForTaskCompletion(apiKey, taskId);

      if (!imageUrl) {
        return {
          error: '图像生成成功但未获取到图片URL',
          prompt: args.prompt,
        };
      }

      console.log('[ImageGen] 图像生成成功:', imageUrl);

      return {
        success: true,
        imageUrl,
        prompt: args.prompt,
        style: args.style || '<auto>',
        size: args.size || '1024*1024',
        message: '图像生成成功！',
      };
    } catch (error) {
      console.error('[ImageGen] 图像生成错误:', error);

      return {
        error: error instanceof Error ? error.message : '图像生成过程中发生未知错误',
        prompt: args.prompt,
      };
    }
  },
};
