import {
  CopilotRuntime,
  OpenAIAdapter,
  copilotRuntimeNextJSAppRouterEndpoint,
} from "@copilotkit/runtime";
import OpenAI from "openai";
import { NextRequest } from "next/server";

// 创建 OpenAI 客户端，使用百炼的 OpenAI 兼容 API
const openai = new OpenAI({
  apiKey: process.env.ALIBABA_API_KEY || "",
  baseURL: process.env.ALIBABA_BASE_URL,
});

// 创建 OpenAIAdapter
const serviceAdapter = new OpenAIAdapter({ 
  openai: openai as any, 
  model: "qwen-turbo",
  keepSystemRole: false,
  disableParallelToolCalls: true,
});

// 创建 CopilotRuntime 实例
const runtime = new CopilotRuntime({
  // 可以在这里配置远程端点、agents 等
});

export const POST = async (req: NextRequest) => {
  try {
    console.log("\n=== [CopilotKit] New Request ===");
    
    const body = await req.json();
    console.log("[CopilotKit] Method:", body.method);
    
    if (body.method === "chat") {
      console.log("[CopilotKit] Chat request received");
      console.log("[CopilotKit] Messages count:", body.body?.messages?.length || 0);
      console.log("[CopilotKit] Tools count:", body.body?.tools?.length || 0);
      
      if (body.body?.tools) {
        console.log("[CopilotKit] Available tools:", body.body.tools.map((t: any) => t.function?.name).join(", "));
      }
    }
    
    // 重新创建请求
    const newReq = new NextRequest(req.url, {
      method: req.method,
      headers: req.headers,
      body: JSON.stringify(body),
    });
    
    const { handleRequest } = copilotRuntimeNextJSAppRouterEndpoint({
      runtime,
      serviceAdapter,
      endpoint: "/api/copilotkit",
    });

    const response = await handleRequest(newReq);
    console.log("[CopilotKit] Response status:", response.status);
    
    // 如果是 chat 请求，检查响应内容
    if (body.method === "chat") {
      const responseClone = response.clone();
      try {
        const responseData = await responseClone.json();
        console.log("[CopilotKit] Response has content:", !!responseData.content);
        console.log("[CopilotKit] Response has tool_calls:", !!responseData.tool_calls);
        if (responseData.tool_calls) {
          console.log("[CopilotKit] Tool calls:", JSON.stringify(responseData.tool_calls, null, 2));
        }
      } catch (e) {
        // 可能是流式响应
        console.log("[CopilotKit] Response is likely streaming");
      }
    }
    
    console.log("=== [CopilotKit] End Request ===\n");
    return response;
  } catch (error) {
    console.error("[CopilotKit] Error:", error);
    return new Response(
      JSON.stringify({ 
        error: "Internal Server Error", 
        message: error instanceof Error ? error.message : String(error)
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
};

// 支持 GET 请求（用于健康检查等）
export const GET = async (req: NextRequest) => {
  return new Response(
    JSON.stringify({ 
      status: "ok", 
      message: "CopilotKit API is running",
      provider: "alibaba-dashscope",
      model: "qwen-turbo"
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }
  );
};
