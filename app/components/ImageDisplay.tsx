"use client";

import { useState, useCallback } from "react";

export interface ImageDisplayProps {
  imageUrl?: string;
  prompt?: string;
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  className?: string;
}

/**
 * 图像生成骨架屏组件 - 内部使用
 * 在图片生成过程中显示加载动画和流光效果
 */
function ImageSkeleton({ prompt, className = "" }: { prompt?: string; className?: string }) {
  return (
    <div className={`w-full ${className}`}>
      {/* 图片区域骨架 - 带流光动画 */}
      <div className="relative w-full aspect-square bg-[#eef1f3] rounded-2xl overflow-hidden flex items-center justify-center">
        {/* Shimmer 流光动画 */}
        <div
          className="absolute inset-0 animate-shimmer"
          style={{
            background: `linear-gradient(
              90deg,
              transparent 0%,
              rgba(74, 64, 224, 0.08) 50%,
              transparent 100%
            )`,
          }}
        />

        {/* 中央加载图标 */}
        <div className="relative z-10 flex flex-col items-center gap-4">
          <svg
            className="w-12 h-12 text-[#4a40e0] animate-spin"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <span className="text-sm text-[#595c5e] font-medium">
            AI 正在创作中
          </span>
        </div>
      </div>

      {/* 提示词显示 */}
      {prompt && (
        <div className="mt-3 px-4 py-3 bg-[#eef1f3] rounded-xl flex items-center gap-2">
          <span className="text-sm">🎨</span>
          <span className="text-sm text-[#595c5e] italic">
            {prompt}
          </span>
        </div>
      )}

      {/* 状态信息 */}
      <div className="mt-3 flex flex-col gap-1">
        <div className="flex items-center gap-2 text-sm text-[#595c5e]">
          <span className="generating-dots">正在生成图片</span>
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
        </div>
        <span className="text-xs text-[#595c5e]/50">
          预计需要 10-15 秒，请稍候...
        </span>
      </div>

      {/* 动画样式 */}
      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }

        .animate-shimmer {
          animation: shimmer 1.8s infinite;
        }

        .generating-dots::after {
          content: '';
          animation: dots 1.5s steps(4, end) infinite;
        }

        @keyframes dots {
          0% { content: ''; }
          25% { content: '.'; }
          50% { content: '..'; }
          75% { content: '...'; }
          100% { content: ''; }
        }
      `}</style>
    </div>
  );
}

/**
 * 图片展示组件 - Tailwind 版本
 * 整合加载、成功、错误三种状态
 */
export function ImageDisplay({
  imageUrl,
  prompt,
  isLoading = false,
  isError = false,
  errorMessage,
  onRetry,
  className = "",
}: ImageDisplayProps) {
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // 处理图片加载完成
  const handleImageLoad = useCallback(() => {
    setIsImageLoaded(true);
  }, []);

  // 处理下载
  const handleDownload = useCallback(async () => {
    if (!imageUrl) return;

    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ai-generated-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("下载失败:", error);
      window.open(imageUrl, "_blank");
    }
  }, [imageUrl]);

  // 加载状态：显示骨架屏
  if (isLoading || (!imageUrl && !isError)) {
    return <ImageSkeleton prompt={prompt} className={className} />;
  }

  // 错误状态
  if (isError) {
    return (
      <div
        className={`w-full p-4 bg-[#ffd9dd] rounded-2xl border border-[#b41340]/20 ${className}`}
      >
        <div className="flex items-center gap-3 mb-2">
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
            图像生成失败
          </span>
        </div>
        <p className="text-sm text-[#595c5e] mb-3 leading-relaxed">
          {errorMessage || "生成过程中出现错误，请重试"}
        </p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-5 py-2.5 bg-[#b41340] text-white rounded-full text-xs font-medium 
                       flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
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
            重新生成
          </button>
        )}
      </div>
    );
  }

  // 正常状态：显示图片
  return (
    <div
      className={`w-full ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 图片容器 */}
      <div
        className={`relative w-full rounded-2xl overflow-hidden bg-[#eef1f3] 
                    transition-shadow duration-300 ${isHovered
            ? "shadow-[0_8px_30px_rgba(74,64,224,0.15)]"
            : "shadow-[0_4px_20px_rgba(0,0,0,0.08)]"
          }`}
      >
        {/* 图片加载占位 */}
        {!isImageLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#eef1f3]">
            <div className="w-10 h-10 border-[3px] border-[#dfe3e6] border-t-[#4a40e0] rounded-full animate-spin" />
          </div>
        )}

        {/* 实际图片 */}
        <img
          src={imageUrl}
          alt={prompt || "AI生成的图片"}
          onLoad={handleImageLoad}
          className={`w-full h-auto transition-opacity duration-300 ${isImageLoaded ? "opacity-100" : "opacity-0"
            }`}
        />

        {/* 悬停操作栏 */}
        {isImageLoaded && (
          <div
            className={`absolute bottom-0 left-0 right-0 p-4 flex gap-2
                       bg-gradient-to-t from-black/60 to-transparent
                       transition-all duration-300 ${isHovered
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-2.5"
              }`}
          >
            <button
              onClick={handleDownload}
              className="px-4 py-2 bg-white/95 text-[#2c2f31] rounded-full text-xs font-medium
                         flex items-center gap-1.5 backdrop-blur-sm hover:bg-white transition-colors cursor-pointer"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
              下载
            </button>
            {onRetry && (
              <button
                onClick={onRetry}
                className="px-4 py-2 bg-white/95 text-[#2c2f31] rounded-full text-xs font-medium
                           flex items-center gap-1.5 backdrop-blur-sm hover:bg-white transition-colors cursor-pointer"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
                </svg>
                重新生成
              </button>
            )}
          </div>
        )}
      </div>

      {/* 提示词 */}
      {prompt && (
        <div className="mt-3 px-4 py-3 bg-[#eef1f3] rounded-xl flex items-start gap-2">
          <span className="text-sm shrink-0">🎨</span>
          <span className="text-sm text-[#595c5e] leading-relaxed break-words">
            {prompt}
          </span>
        </div>
      )}
    </div>
  );
}

export default ImageDisplay;
