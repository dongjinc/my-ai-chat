"use client";

import { useState, useEffect, useRef, type RefObject } from "react";
import { colors } from "./constants";
import { ThinkBlock, extractReasoning } from "../ThinkBlock";

interface ChatMessagesProps {
  messages: any[];
  status: string;
  formatTime: (ts: number) => string;
  getMessageTimestamp: (msgId: string) => number;
  getMessageContent: (msg: any) => any;
  messagesEndRef: RefObject<HTMLDivElement | null>;
  onFilesDrop: (files: FileList) => void;
  onCopy: (message: any) => void;
  onRegenerate: (messageId: string) => void;
}

export function ChatMessages({
  messages,
  status,
  formatTime,
  getMessageTimestamp,
  getMessageContent,
  messagesEndRef,
  onFilesDrop,
  onCopy,
  onRegenerate,
}: ChatMessagesProps) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const dragCounterRef = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const isLoading = status === "streaming" || status === "submitted";
  const isThinking =
    status === "streaming" &&
    messages.length > 0 &&
    messages[messages.length - 1]?.role === "assistant";

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      dragCounterRef.current += 1;
      if (dragCounterRef.current === 1) {
        setIsDraggingOver(true);
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      dragCounterRef.current -= 1;
      if (dragCounterRef.current <= 0) {
        dragCounterRef.current = 0;
        setIsDraggingOver(false);
      }
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      dragCounterRef.current = 0;
      setIsDraggingOver(false);
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        onFilesDrop(e.dataTransfer.files);
      }
    };

    container.addEventListener("dragover", handleDragOver);
    container.addEventListener("dragenter", handleDragEnter);
    container.addEventListener("dragleave", handleDragLeave);
    container.addEventListener("drop", handleDrop);

    return () => {
      container.removeEventListener("dragover", handleDragOver);
      container.removeEventListener("dragenter", handleDragEnter);
      container.removeEventListener("dragleave", handleDragLeave);
      container.removeEventListener("drop", handleDrop);
    };
  }, [onFilesDrop]);

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto pt-20 pb-48 px-4 sm:px-8 relative"
      style={{
        scrollbarWidth: "none",
        msOverflowStyle: "none",
      }}
    >
      <div className="max-w-3xl mx-auto space-y-9">
        {messages.length === 0 ? (
          <div className="h-[60vh] flex flex-col items-center justify-center gap-5">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl shadow-xl"
              style={{
                backgroundColor: colors.primary,
                boxShadow: "0 8px 32px rgba(74, 64, 224, 0.3)",
              }}
            >
              🤖
            </div>
            <h1
              className="text-xl font-bold text-center"
              style={{
                color: colors["on-surface"],
                fontFamily: "'Manrope', sans-serif",
              }}
            >
              Good morning, how can we think today?
            </h1>
            <p
              className="text-center max-w-md"
              style={{ color: colors["on-surface-variant"] }}
            >
              I&apos;m your AI assistant, ready to help you with analysis,
              coding, writing, and more.
            </p>
          </div>
        ) : (
          messages.map((m, index) => {
            const isLast = index === messages.length - 1;

            return (
              <div
                key={m.id}
                className={`flex gap-4 ${
                  m.role === "user" ? "flex-row-reverse" : ""
                }`}
              >
                {/* Avatar */}
                <div
                  className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center ${
                    m.role === "user" ? "overflow-hidden" : ""
                  }`}
                  style={{
                    backgroundColor:
                      m.role === "user"
                        ? `${colors["primary-container"]}20`
                        : colors["surface-container-low"],
                  }}
                >
                  {m.role === "user" ? (
                    <div
                      className="w-full h-full flex items-center justify-center text-white font-bold"
                      style={{ backgroundColor: colors.primary }}
                    >
                      AS
                    </div>
                  ) : (
                    <svg
                      className="w-5 h-5"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                      style={{ color: colors.primary }}
                    >
                      <svg
                        className="w-5 h-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                      </svg>
                    </svg>
                  )}
                </div>

                {/* Message Content */}
                <div
                  className={`space-y-1 ${
                    m.role === "user" ? "items-end" : ""
                  } flex flex-col flex-1`}
                >
                  <div
                    className={`message-bubble relative p-4 shadow-sm transition-shadow hover:shadow-md ${
                      m.role === "user"
                        ? "rounded-3xl rounded-tr-sm"
                        : "rounded-3xl rounded-tl-sm"
                    }`}
                    style={{
                      backgroundColor:
                        m.role === "user"
                          ? colors.primary
                          : colors["surface-container-lowest"],
                      color:
                        m.role === "user"
                          ? colors["on-primary"]
                          : colors["on-surface"],
                      border:
                        m.role === "assistant"
                          ? `1px solid ${colors["outline-variant"]}10`
                          : "none",
                      maxWidth: "90%",
                    }}
                  >
                    {m.role === "assistant" &&
                      (() => {
                        const { reasoning, isStreamingReasoning } =
                          extractReasoning(m);
                        return (
                          <>
                            {reasoning && (
                              <div className="mb-4">
                                <ThinkBlock
                                  content={reasoning}
                                  isStreaming={
                                    isStreamingReasoning &&
                                    isLast &&
                                    status === "streaming"
                                  }
                                />
                              </div>
                            )}
                            <div
                              className="text-[15px] leading-7"
                              style={{ fontFamily: "'Inter', sans-serif" }}
                            >
                              {getMessageContent(m)}
                            </div>
                          </>
                        );
                      })()}
                    {m.role === "user" && (
                      <div
                        className="text-[15px] leading-7"
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      >
                        {getMessageContent(m)}
                      </div>
                    )}

                    {/* Message Actions */}
                    <div
                      className={`message-actions absolute -bottom-14 flex items-center gap-1 ${
                        m.role === "user" ? "right-0" : "left-0"
                      }`}
                    >
                      <button
                        onClick={() => onCopy(m)}
                        className="p-2 rounded-full hover:bg-black/5 transition-colors"
                        style={{ color: colors["on-surface-variant"] }}
                        title="复制"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                          />
                        </svg>
                      </button>
                      {/* 只在最后一条 AI 消息显示重新生成按钮 */}
                      {m.role === "assistant" && isLast && (
                        <button
                          onClick={() => onRegenerate(m.id)}
                          className="p-2 rounded-full hover:bg-black/5 transition-colors"
                          style={{ color: colors["on-surface-variant"] }}
                          title="重新生成"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.5}
                              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                            />
                          </svg>
                        </button>
                      )}
                      {m.role === "user" && (
                        <button
                          className="p-2 rounded-full hover:bg-black/5 transition-colors"
                          style={{ color: colors["on-surface-variant"] }}
                          title="编辑"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.5}
                              d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                            />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Timestamp */}
                  <p
                    className="text-[10px] font-bold uppercase tracking-widest px-1 pt-1"
                    style={{ color: `${colors["on-surface-variant"]}60` }}
                  >
                    {formatTime(getMessageTimestamp(m.id))} •{" "}
                    {m.role === "user" ? "You" : "Luminary AI"}
                  </p>
                </div>
              </div>
            );
          })
        )}

        {/* Thinking State */}
        {isLoading && !isThinking && (
          <div className="flex gap-4">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ backgroundColor: colors["surface-container-low"] }}
            >
              <svg
                className="w-5 h-5 animate-spin"
                fill="currentColor"
                viewBox="0 0 24 24"
                style={{ color: colors.primary }}
              >
                <path
                  d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 18a8 8 0 110-16 8 8 0 010 16z"
                  opacity=".3"
                />
                <path d="M12 2a10 10 0 0110 10h-2a8 8 0 00-8-8V2z" />
              </svg>
            </div>
            <div
              className="flex items-center gap-2 px-4 py-3 rounded-2xl rounded-tl-sm"
              style={{
                backgroundColor: colors["surface-container-lowest"],
                border: `1px solid ${colors["outline-variant"]}10`,
              }}
            >
              <span className="thinking-dots flex gap-1">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: colors.primary }}
                />
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: colors.primary }}
                />
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: colors.primary }}
                />
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Drag Overlay */}
      {isDraggingOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/10 pointer-events-none">
          <div
            className="mx-4 max-w-lg w-full rounded-3xl border-2 border-dashed p-10 text-center"
            style={{
              backgroundColor: colors["surface-container-lowest"],
              borderColor: colors.primary,
              color: colors.primary,
            }}
          >
            <svg
              className="mx-auto mb-4 h-12 w-12"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <p className="text-lg font-semibold mb-2">释放以上传文件</p>
            <p
              className="text-xs mb-4"
              style={{ color: colors["on-surface-variant"] }}
            >
              支持文件类型
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {[
                { icon: "image", ext: "*.jpg, *.png, *.gif, ...", mime: "image/*" },
                { icon: "pdf", ext: "*.pdf", mime: "application/pdf" },
              ].map((type) => (
                <div
                  key={type.mime}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs"
                  style={{
                    backgroundColor: `${colors.primary}15`,
                    color: colors.primary,
                  }}
                  title={type.mime}
                >
                  {type.icon === "image" ? (
                    <svg
                      className="w-4 h-4"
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
                  ) : (
                    <svg
                      className="w-4 h-4"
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
                  )}
                  <span className="font-medium">{type.ext}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
