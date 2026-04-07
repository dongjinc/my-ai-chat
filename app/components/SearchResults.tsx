"use client";

import { useState } from "react";

interface SearchResultItem {
  title: string;
  url: string;
  content: string;
  score: number;
}

export interface SearchResultsProps {
  query: string;
  answer?: string;
  results?: SearchResultItem[];
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  className?: string;
}

/**
 * 搜索结果骨架屏组件
 */
function SearchResultsSkeleton() {
  return (
    <div className="w-full max-w-2xl bg-[#f8fafc] rounded-2xl border border-[#e2e8f0] overflow-hidden">
      {/* 头部骨架 */}
      <div className="w-full px-4 py-3 flex items-center justify-between bg-gradient-to-r from-[#4a40e0]/5 to-transparent">
        <div className="flex items-center gap-2">
          <span className="text-lg">🔍</span>
          <div className="flex flex-col gap-1">
            <div className="h-4 w-16 bg-[#dfe3e6] rounded animate-pulse" />
            <div className="h-3 w-32 bg-[#eef1f3] rounded animate-pulse" />
          </div>
        </div>
        <div className="h-5 w-10 bg-[#dfe3e6] rounded-full animate-pulse" />
      </div>

      {/* 内容骨架 */}
      <div className="p-4 space-y-3">
        {/* 智能摘要骨架 */}
        <div className="bg-[#4a40e0]/5 rounded-xl p-4 border-l-4 border-[#4a40e0]/30">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm">✨</span>
            <div className="h-4 w-16 bg-[#dfe3e6] rounded animate-pulse" />
          </div>
          <div className="space-y-2">
            <div className="h-3 w-full bg-[#eef1f3] rounded animate-pulse" />
            <div className="h-3 w-4/5 bg-[#eef1f3] rounded animate-pulse" />
            <div className="h-3 w-3/5 bg-[#eef1f3] rounded animate-pulse" />
          </div>
        </div>

        {/* 搜索结果列表骨架 */}
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-xl p-4 border border-[#e2e8f0]">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-[#4a40e0]/10 animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 bg-[#dfe3e6] rounded animate-pulse" />
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-[#eef1f3] animate-pulse" />
                  <div className="h-3 w-20 bg-[#eef1f3] rounded animate-pulse" />
                  <div className="h-3 w-14 bg-[#eef1f3] rounded animate-pulse" />
                </div>
                <div className="space-y-1">
                  <div className="h-3 w-full bg-[#eef1f3] rounded animate-pulse" />
                  <div className="h-3 w-5/6 bg-[#eef1f3] rounded animate-pulse" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 错误状态组件
 */
function SearchResultsError({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="w-full max-w-2xl p-6 bg-[#ffd9dd] rounded-2xl border border-[#b41340]/20">
      <div className="flex items-center gap-3 mb-3">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          className="text-[#b41340] shrink-0"
        >
          <path
            d="M12 8V12M12 16H12.01M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-[15px] font-semibold text-[#b41340]">
          搜索失败
        </span>
      </div>
      <p className="text-sm text-[#595c5e] mb-4 leading-relaxed">
        {message || "搜索过程中出现错误，请重试"}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-5 py-2.5 bg-[#b41340] text-white rounded-full text-sm font-medium 
                     flex items-center gap-1.5 hover:opacity-90 transition-opacity"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
          </svg>
          重新搜索
        </button>
      )}
    </div>
  );
}

/**
 * 搜索结果展示组件
 */
export function SearchResults({
  query,
  answer,
  results,
  isLoading = false,
  isError = false,
  errorMessage,
  onRetry,
  className = "",
}: SearchResultsProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  // 复制链接
  const handleCopyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl(null), 2000);
    } catch (err) {
      window.open(url, "_blank");
    }
  };

  // 获取域名
  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname.replace("www.", "");
    } catch {
      return url;
    }
  };

  // 获取网站图标
  const getFavicon = (url: string) => {
    try {
      const domain = new URL(url).hostname;
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
    } catch {
      return null;
    }
  };

  // 加载中状态：显示骨架屏
  if (isLoading) {
    return <SearchResultsSkeleton />;
  }

  // 错误状态
  if (isError) {
    return <SearchResultsError message={errorMessage} onRetry={onRetry} />;
  }

  if (!results || results.length === 0) {
    return null;
  }

  return (
    <div
      className={`w-full max-w-2xl bg-[#f8fafc] rounded-2xl border border-[#e2e8f0] overflow-hidden ${className}`}
    >
      {/* 头部 - 可折叠 */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 flex items-center justify-between bg-gradient-to-r from-[#4a40e0]/5 to-transparent hover:from-[#4a40e0]/10 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-lg">🔍</span>
          <div className="flex flex-col items-start">
            <span className="text-sm font-medium text-[#2c2f31]">
              搜索结果
            </span>
            <span className="text-xs text-[#595c5e] truncate max-w-[200px] sm:max-w-[300px]">
              {query}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#595c5e] bg-white/80 px-2 py-0.5 rounded-full">
            {results.length} 条
          </span>
          <svg
            className={`w-5 h-5 text-[#595c5e] transition-transform duration-200 ${isExpanded ? "rotate-180" : ""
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
        </div>
      </button>

      {/* 展开内容 */}
      {isExpanded && (
        <div className="p-4 space-y-4">
          {/* 智能摘要 */}
          {answer && (
            <div className="bg-[#4a40e0]/5 rounded-xl p-4 border-l-4 border-[#4a40e0]">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm">✨</span>
                <span className="text-sm font-medium text-[#4a40e0]">
                  智能摘要
                </span>
              </div>
              <p className="text-sm text-[#2c2f31] leading-relaxed">{answer}</p>
            </div>
          )}

          {/* 搜索结果列表 */}
          <div className="space-y-3">
            {results.map((result, index) => (
              <div
                key={index}
                className="group bg-white rounded-xl p-4 border border-[#e2e8f0] hover:border-[#4a40e0]/30 hover:shadow-md transition-all"
              >
                {/* 标题行 */}
                <div className="flex items-start gap-3">
                  {/* 序号 */}
                  <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-[#4a40e0]/10 text-[#4a40e0] text-xs font-bold rounded-full">
                    {index + 1}
                  </span>

                  {/* 内容 */}
                  <div className="flex-1 min-w-0">
                    {/* 标题和链接 */}
                    <a
                      href={result.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block mb-1"
                    >
                      <h4 className="text-sm font-semibold text-[#4a40e0] group-hover:underline line-clamp-2">
                        {result.title}
                      </h4>
                    </a>

                    {/* 域名和分数 */}
                    <div className="flex items-center gap-2 mb-2">
                      {getFavicon(result.url) && (
                        <img
                          src={getFavicon(result.url)!}
                          alt=""
                          className="w-4 h-4 rounded"
                        />
                      )}
                      <span className="text-xs text-[#595c5e]">
                        {getDomain(result.url)}
                      </span>
                      <span
                        className={`text-xs px-1.5 py-0.5 rounded ${result.score > 0.8
                            ? "bg-green-100 text-green-700"
                            : result.score > 0.6
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                      >
                        相关度 {(result.score * 100).toFixed(0)}%
                      </span>
                    </div>

                    {/* 摘要 */}
                    <p className="text-sm text-[#595c5e] leading-relaxed line-clamp-3">
                      {result.content}
                    </p>

                    {/* 操作按钮 */}
                    <div className="flex items-center gap-2 mt-3">
                      <a
                        href={result.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#4a40e0] hover:underline flex items-center gap-1"
                      >
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                          />
                        </svg>
                        访问链接
                      </a>
                      <span className="text-[#e2e8f0]">|</span>
                      <button
                        onClick={() => handleCopyLink(result.url)}
                        className="text-xs text-[#595c5e] hover:text-[#4a40e0] flex items-center gap-1 transition-colors"
                      >
                        {copiedUrl === result.url ? (
                          <>
                            <svg
                              className="w-3 h-3"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                            已复制
                          </>
                        ) : (
                          <>
                            <svg
                              className="w-3 h-3"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                              />
                            </svg>
                            复制链接
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default SearchResults;
