"use client";

import { useState } from "react";
import { Markdown } from "./Markdown";

// 思考过程文字背景动画样式
const thinkingAnimationStyles = `
  @keyframes thinking-bg {
    0%, 100% { background-position: 0% 50% }
    50% { background-position: 100% 50% }
  }
  .thinking-title-animated {
    background: linear-gradient(90deg,  rgb(253 224 71 / 0.8), rgb(248 113 113 / 0.6), rgb(96 165 250 / 0.6), rgb(251 146 60 / 0.6), rgb(192 132 252 / 0.6), rgb(244 114 182 / 0.6), rgb(163 230 53 / 0.6), rgb(232 121 249 / 0.6));
    background-size: 400% 400%;
    animation: thinking-bg 8s ease infinite;
    color: transparent;
    -webkit-background-clip: text;
    background-clip: text;
  }
`;

interface ThinkBlockProps {
  content: string;
  isStreaming?: boolean;
}

export function ThinkBlock({ content, isStreaming }: ThinkBlockProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: thinkingAnimationStyles }} />
      <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50/60 overflow-hidden">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-amber-100/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <svg
              className="w-4 h-4 text-amber-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
              />
            </svg>
            <span
              className={`text-sm font-medium ${isStreaming ? "thinking-title-animated text-gray-900" : "text-amber-700"}`}
            >
              {isStreaming ? "思考中" : "思考过程"}
            </span>
            {isStreaming && (
              <span className="flex gap-0.5">
                <span className="w-1 h-1 bg-amber-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1 h-1 bg-amber-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1 h-1 bg-amber-500 rounded-full animate-bounce" />
              </span>
            )}
          </div>
          <svg
            className={`w-4 h-4 text-amber-600 transition-transform duration-300 ${
              isExpanded ? "rotate-180" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {/* 带过渡动画的内容区域 */}
        <div
          className={`grid transition-all duration-300 ease-in-out ${
            isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="px-3 pb-3 pt-1 text-sm text-amber-800/80 border-t border-amber-100">
              <div className="leading-relaxed">
                <Markdown content={content} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// 从 ai-sdk 的 message parts 中提取 reasoning 内容
export function extractReasoning(message: any): {
  reasoning: string | null;
  text: string;
  isStreamingReasoning: boolean;
} {
  if (!message)
    return { reasoning: null, text: "", isStreamingReasoning: false };

  // 调试用：打印消息结构（开发环境）
  if (process.env.NODE_ENV === "development" && message.role === "assistant") {
    // console.log(
    //   "[ThinkBlock] message.parts:",
    //   JSON.stringify(message.parts, null, 2),
    // );
    // console.log("[ThinkBlock] message.content:", message.content);
  }

  // 优先从 parts 中提取 reasoning
  if (message.parts && Array.isArray(message.parts)) {
    const reasoningParts = message.parts
      .filter((p: any) => p.type === "reasoning")
      .map((p: any) => p.text || p.reasoning || "");
    const textParts = message.parts
      .filter((p: any) => p.type === "text")
      .map((p: any) => p.text || "");

    const reasoning =
      reasoningParts.length > 0 ? reasoningParts.join("") : null;
    const text = textParts.join("");

    // 检查是否还在流式输出 reasoning（最后一个 part 是 reasoning 且没有结束标志）
    const lastPart = message.parts[message.parts.length - 1];
    const isStreamingReasoning = lastPart?.type === "reasoning";

    if (reasoning) {
      return { reasoning, text, isStreamingReasoning };
    }
  }

  // 回退：从 content 文本中解析 <think> 标签
  const content = message.content || "";
  const parsed = parseMessageContent(content);
  return {
    reasoning: parsed.thinking,
    text: parsed.answer,
    isStreamingReasoning: parsed.isThinking,
  };
}

// 解析消息内容，分离思考过程和正式回答
function parseMessageContent(content: string): {
  thinking: string | null;
  answer: string;
  isThinking: boolean;
} {
  const thinkStartMatch = content.match(/<think>/i);
  const thinkEndMatch = content.match(/<\/think>/i);

  // 有完整的 think 标签
  if (thinkStartMatch && thinkEndMatch) {
    const startIndex = thinkStartMatch.index!;
    const endIndex = thinkEndMatch.index! + thinkEndMatch[0].length;
    const thinking = content.slice(startIndex + 7, thinkEndMatch.index!).trim();
    const answer = (
      content.slice(0, startIndex) + content.slice(endIndex)
    ).trim();
    return { thinking: thinking || null, answer, isThinking: false };
  }

  // 只有开始标签，还在思考中
  if (thinkStartMatch && !thinkEndMatch) {
    const startIndex = thinkStartMatch.index!;
    const thinking = content.slice(startIndex + 7).trim();
    const answer = content.slice(0, startIndex).trim();
    return { thinking: thinking || null, answer, isThinking: true };
  }

  // 没有 think 标签
  return { thinking: null, answer: content, isThinking: false };
}
