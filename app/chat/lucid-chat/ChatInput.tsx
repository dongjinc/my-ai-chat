"use client";

import type { RefObject, KeyboardEvent, FormEvent } from "react";
import { colors } from "./constants";

interface ChatInputProps {
  isLoading: boolean;
  deepThinking: boolean;
  searchMode: boolean;
  sidebarCollapsed: boolean;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  attachments: File[];
  onSubmit: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
  onInput: (e: FormEvent<HTMLTextAreaElement>) => void;
  onStop: () => void;
  onToggleDeepThinking: () => void;
  onToggleSearchMode: () => void;
  onRemoveAttachment: (index: number) => void;
}

export function ChatInput({
  isLoading,
  deepThinking,
  searchMode,
  sidebarCollapsed,
  textareaRef,
  attachments,
  onSubmit,
  onKeyDown,
  onInput,
  onStop,
  onToggleDeepThinking,
  onToggleSearchMode,
  onRemoveAttachment,
}: ChatInputProps) {
  return (
    <div
      className="fixed bottom-0 right-0 left-0 p-4 z-20"
      style={{
        background: `linear-gradient(to top, ${colors.surface}, transparent)`,
        marginLeft: sidebarCollapsed ? 0 : "260px",
      }}
    >
      <div className="max-w-3xl mx-auto">
        {/* Mode Toggle Buttons */}
        <div className="flex items-center gap-2 mb-3">
          <button
            onClick={onToggleDeepThinking}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              deepThinking
                ? "bg-[#4a40e0] text-white shadow-md"
                : "bg-[#eef1f3] text-[#595c5e] hover:bg-[#dfe3e6]"
            }`}
          >
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
            深度思考
          </button>

          <button
            onClick={onToggleSearchMode}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              searchMode
                ? "bg-[#4a40e0] text-white shadow-md"
                : "bg-[#eef1f3] text-[#595c5e] hover:bg-[#dfe3e6]"
            }`}
          >
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            联网搜索
          </button>
        </div>

        {/* Attachments */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {attachments.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium"
                style={{
                  backgroundColor: colors["surface-container-high"],
                  color: colors["on-surface-variant"],
                }}
              >
                {file.type.startsWith("image/") ? (
                  <svg
                    className="w-3.5 h-3.5 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                ) : file.type === "application/pdf" ? (
                  <svg
                    className="w-3.5 h-3.5 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-3.5 h-3.5 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                    />
                  </svg>
                )}
                <span className="truncate max-w-[120px]">{file.name}</span>
                <button
                  onClick={() => onRemoveAttachment(index)}
                  className="p-0.5 rounded-full hover:bg-black/5 transition-colors"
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
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}

        <div
          className="flex relative rounded-3xl shadow-lg transition-shadow hover:shadow-xl"
          style={{
            backgroundColor: colors["surface-container-lowest"],
            boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
          }}
        >
          <textarea
            ref={textareaRef}
            placeholder={
              searchMode
                ? "输入搜索内容，联网获取最新信息..."
                : "输入消息，按 Enter 发送，Shift+Enter 换行..."
            }
            onKeyDown={onKeyDown}
            onInput={onInput}
            disabled={isLoading}
            className="w-full px-5 py-4 pr-14 bg-transparent resize-none outline-none text-[15px] rounded-3xl"
            style={{
              color: colors["on-surface"],
              fontFamily: "'Inter', sans-serif",
              minHeight: "56px",
              maxHeight: "200px",
            }}
            rows={1}
          />
          <button
            onClick={isLoading ? onStop : onSubmit}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full transition-all hover:scale-105 active:scale-95"
            style={{
              backgroundColor: isLoading
                ? colors["surface-variant"]
                : colors.primary,
              color: colors["on-primary"],
            }}
          >
            {isLoading ? (
              <svg
                className="w-5 h-5"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            ) : (
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                />
              </svg>
            )}
          </button>
        </div>
        <p
          className="text-center text-[11px] font-medium mt-2"
          style={{ color: `${colors["on-surface-variant"]}70` }}
        >
          AI 生成内容仅供参考，请核实重要信息
        </p>
      </div>
    </div>
  );
}
