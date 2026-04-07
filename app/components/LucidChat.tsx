"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useChat } from "@ai-sdk/react";
import { Markdown } from "./Markdown";
import { ThinkBlock, extractReasoning } from "./ThinkBlock";
import WeatherCard from "./WeatherCard";
import { ImageDisplay } from "./ImageDisplay";
import { SearchResults } from "./SearchResults";
import { colors, type ChatSession } from "./lucid-chat/constants";
import {
  saveSessionMessages,
  loadSessionMessages,
  deleteSessionMessages,
} from "../lib/image-db";
import { ChatSidebar } from "./lucid-chat/ChatSidebar";
import { ChatHeader } from "./lucid-chat/ChatHeader";
import { ChatMessages } from "./lucid-chat/ChatMessages";
import { ChatInput } from "./lucid-chat/ChatInput";
import { ChatDialogs } from "./lucid-chat/ChatDialogs";

export default function LucidChat() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [deepThinking, setDeepThinking] = useState(false);
  const [searchMode, setSearchMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "info" | "error" } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messageTimestamps = useRef<Record<string, number>>({});

  // Load sessions
  useEffect(() => {
    const saved = localStorage.getItem("chat-sessions");
    const savedActive = localStorage.getItem("chat-active-session");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as ChatSession[];
        Promise.all(
          parsed.map(async (s) => {
            const fullMessages = await loadSessionMessages(s.id);
            return { ...s, messages: fullMessages || s.messages };
          }),
        )
          .then((restored) => {
            setSessions(restored);
            const targetId =
              savedActive && restored.find((s) => s.id === savedActive)
                ? savedActive
                : restored[0]?.id || "";
            setActiveSessionId(targetId);
            const active = restored.find((s) => s.id === targetId);
            if (active?.messages) {
              setMessages(active.messages);
            }
          })
          .catch(() => {
            createNewSession();
          });
      } catch {
        createNewSession();
      }
    } else {
      createNewSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save sessions
  useEffect(() => {
    if (sessions.length > 0) {
      try {
        localStorage.setItem("chat-sessions", JSON.stringify(sessions));
        localStorage.setItem("chat-active-session", activeSessionId);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn("Failed to save sessions to localStorage:", e);
      }
    }
  }, [sessions, activeSessionId]);

  const activeSession = sessions.find((s) => s.id === activeSessionId);

  const { messages, sendMessage, status, stop, setMessages, regenerate } = useChat({
    id: activeSessionId || "default",
    messages: activeSession?.messages || [],
  });

  // Save messages to session with timestamps
  useEffect(() => {
    if (
      activeSessionId &&
      messages.length > 0 &&
      status !== "streaming" &&
      status !== "submitted"
    ) {
      // Persist full messages (with data URLs) to IndexedDB
      saveSessionMessages(activeSessionId, messages).catch((e) => {
        // eslint-disable-next-line no-console
        console.warn("Failed to save messages to IndexedDB:", e);
      });

      setSessions((prev) => {
        const existingTimestamps = new Map(
          prev
            .find((s) => s.id === activeSessionId)
            ?.messages?.map((m) => [m.id, m.createdAt]) || [],
        );
        const messagesWithTimestamp = messages.map((m) => {
          const ts = m.createdAt || existingTimestamps.get(m.id) || Date.now();
          return { ...m, createdAt: ts };
        });

        messagesWithTimestamp.forEach((m) => {
          messageTimestamps.current[m.id] = m.createdAt;
        });

        // Strip large data URLs from file/image parts before storing in localStorage
        const strippedMessages = messagesWithTimestamp.map((m: any) => {
          if (!m.parts) return m;
          return {
            ...m,
            parts: m.parts.map((part: any) => {
              if (part.type === "file") {
                return { ...part, url: undefined };
              }
              if (part.type === "image") {
                return { ...part, url: undefined, image: undefined };
              }
              return part;
            }),
          };
        });

        return prev.map((s) =>
          s.id === activeSessionId
            ? { ...s, messages: strippedMessages, updatedAt: Date.now() }
            : s,
        );
      });
    }
  }, [messages, status, activeSessionId]);

  const createNewSession = useCallback(() => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: "New Chat",
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setMessages([]);
  }, [setMessages]);

  const switchSession = useCallback((session: ChatSession) => {
    setActiveSessionId(session.id);
    setMobileMenuOpen(false);
  }, []);

  const handleDeleteSession = (id: string) => {
    setSessionToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (sessionToDelete) {
      setSessions((prev) => prev.filter((s) => s.id !== sessionToDelete));
      deleteSessionMessages(sessionToDelete).catch(() => {});
      if (activeSessionId === sessionToDelete) {
        const remaining = sessions.filter((s) => s.id !== sessionToDelete);
        if (remaining.length > 0) {
          setActiveSessionId(remaining[0].id);
        } else {
          createNewSession();
        }
      }
    }
    setDeleteDialogOpen(false);
    setSessionToDelete(null);
  };

  const handleEditTitle = (id: string, currentTitle: string) => {
    setEditingId(id);
    setEditTitle(currentTitle);
  };

  const saveTitle = () => {
    if (editingId && editTitle.trim()) {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === editingId ? { ...s, title: editTitle.trim() } : s,
        ),
      );
    }
    setEditingId(null);
    setEditTitle("");
  };

  const isLoading = status === "streaming" || status === "submitted";

  async function convertFilesToDataURLs(files: File[]) {
    return Promise.all(
      Array.from(files).map(
        (file) =>
          new Promise<{
            type: "file";
            mediaType: string;
            url: string;
            filename: string;
          }>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              resolve({
                type: "file",
                filename: file.name,
                mediaType: file.type,
                url: reader.result as string,
              });
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
          }),
      ),
    );
  }

  const handleSubmit = async () => {
    const text = textareaRef.current?.value || "";
    const hasText = text.trim().length > 0;
    const hasAttachments = attachments.length > 0;
    if ((!hasText && !hasAttachments) || isLoading) return;

    const activeSession = sessions.find((s) => s.id === activeSessionId);
    if (
      activeSession &&
      (activeSession.title === "New Chat" || activeSession.title === "新对话")
    ) {
      let newTitle = text.trim();
      if (!newTitle && hasAttachments) {
        newTitle = attachments[0]?.name || "图片";
      }
      if (newTitle) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === activeSessionId ? { ...s, title: newTitle } : s,
          ),
        );
      }
    }

    const payload: {
      text: string;
      files?: {
        type: "file";
        mediaType: string;
        url: string;
      }[];
    } = { text: text.trim() };

    // 转换所有附件（图片和 PDF）为 file parts
    // PDF 会在后端解析
    if (hasAttachments) {
      const fileParts = await convertFilesToDataURLs(attachments);
      payload.files = fileParts;
    }

    sendMessage(payload, { body: { data: { deepThinking, searchMode } } });
    if (textareaRef.current) {
      textareaRef.current.value = "";
      textareaRef.current.style.height = "auto";
    }
    setAttachments([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const target = e.currentTarget;
    target.style.height = "auto";
    target.style.height = `${Math.min(target.scrollHeight, 192)}px`;
  };

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getMessageTimestamp = useCallback(
    (msgId: string) => {
      const fromSession = sessions
        .find((s) => s.id === activeSessionId)
        ?.messages.find((m) => m.id === msgId)?.createdAt;
      if (fromSession) return fromSession;
      if (!messageTimestamps.current[msgId]) {
        messageTimestamps.current[msgId] = Date.now();
      }
      return messageTimestamps.current[msgId];
    },
    [sessions, activeSessionId],
  );

  // 获取消息的纯文本内容（用于复制）
  const getMessageText = useCallback((message: any): string => {
    if (!message) return "";
    if (message.content) return message.content;
    if (message.parts) {
      return message.parts
        .map((part: any) => {
          switch (part.type) {
            case "text":
              return part.text;
            case "tool-weather":
              return `[天气信息]`;
            case "tool-generateImage":
              return `[图片生成: ${part.output?.prompt || ""}]`;
            case "tool-webSearch":
              return `[搜索结果: ${part.output?.query || ""}]`;
            case "file":
              return `[文件: ${part.filename || "附件"}]`;
            case "image":
              return `[图片]`;
            default:
              return "";
          }
        })
        .filter(Boolean)
        .join("\n");
    }
    return "";
  }, []);

  // 复制消息内容
  const handleCopy = useCallback(
    async (message: any) => {
      const text = getMessageText(message);
      if (text) {
        try {
          await navigator.clipboard.writeText(text);
          setToast({ message: "已复制到剪贴板", type: "info" });
          setTimeout(() => setToast(null), 2000);
        } catch {
          setToast({ message: "复制失败", type: "error" });
          setTimeout(() => setToast(null), 2000);
        }
      }
    },
    [getMessageText],
  );

  // 重新生成 AI 回复
  const handleRegenerate = useCallback(
    (messageId: string) => {
      if (regenerate) {
        regenerate({ messageId });
      }
    },
    [regenerate],
  );

  const getMessageContent = useCallback(
    (message: any): any => {
      if (!message) return "";
      if (message.content) return message.content;
      if (message.parts) {
        return message.parts
          .map((part: any, index: number) => {
            const key = `${part.type}-${index}`;
            switch (part.type) {
              case "tool-weather":
                return (
                  <WeatherCard
                    key={key}
                    current={part.output?.current}
                    forecast={part.output?.forecast}
                    output={part.output}
                  />
                );
              case "tool-generateImage":
                return (
                  <ImageDisplay
                    key={key}
                    imageUrl={part.output?.imageUrl}
                    prompt={part.output?.prompt}
                    isLoading={
                      part.output?.isGenerating ||
                      (!part.output?.imageUrl && !part.output?.error)
                    }
                    isError={!!part.output?.error}
                    errorMessage={part.output?.error}
                    onRetry={() => {
                      if (part.output?.prompt) {
                        sendMessage(
                          { text: `重新生成: ${part.output.prompt}` },
                          { body: { data: { deepThinking, searchMode } } },
                        );
                      }
                    }}
                  />
                );
              case "tool-webSearch": {
                const isSearchLoading =
                  !part.output?.results && !part.output?.error;
                const isSearchError = !!part.output?.error;
                return (
                  <SearchResults
                    key={key}
                    query={part.output?.query || ""}
                    answer={part.output?.answer}
                    results={part.output?.results}
                    isLoading={isSearchLoading}
                    isError={isSearchError}
                    errorMessage={part.output?.error}
                    onRetry={() => {
                      if (part.output?.query) {
                        sendMessage(
                          { text: `重新搜索: ${part.output.query}` },
                          { body: { data: { deepThinking, searchMode } } },
                        );
                      }
                    }}
                  />
                );
              }
              case "text":
                return <Markdown key={key} content={part.text} />;
              case "file": {
                if (part.mediaType?.startsWith("image/")) {
                  return (
                    <img
                      key={key}
                      src={part.url}
                      alt={part.filename || "image"}
                      className="max-w-full rounded-xl cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => setPreviewImage(part.url)}
                    />
                  );
                }
                // PDF 文件
                if (part.mediaType === "application/pdf") {
                  return (
                    <div
                      key={key}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl"
                      style={{
                        backgroundColor: colors["surface-container-high"],
                        color: colors["on-surface-variant"],
                      }}
                    >
                      <svg
                        className="w-4 h-4 flex-shrink-0"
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
                      <span className="text-sm truncate max-w-[200px]">
                        {part.filename || "PDF 文档"}
                      </span>
                    </div>
                  );
                }
                return (
                  <div
                    key={key}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: colors["surface-container-high"],
                      color: colors["on-surface-variant"],
                    }}
                  >
                    <svg
                      className="w-4 h-4 flex-shrink-0"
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
                    <span className="text-sm truncate max-w-[200px]">
                      {part.filename || "文件"}
                    </span>
                  </div>
                );
              }
              case "image":
                return (
                  <img
                    key={key}
                    src={part.url || part.image}
                    alt=""
                    className="max-w-full rounded-xl cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => setPreviewImage(part.url || part.image)}
                  />
                );
              default:
                return null;
            }
          })
          .filter(Boolean);
      }
      return "";
    },
    [deepThinking, searchMode, sendMessage],
  );

  const handleFilesDrop = useCallback(
    (files: FileList) => {
      if (isLoading) return;
      const allowedTypes = ["image/", "application/pdf"];
      const newFiles = Array.from(files).filter((file) =>
        allowedTypes.some((type) => file.type.startsWith(type)),
      );
      if (newFiles.length === 0) {
        setToast({ message: "当前支持图片和 PDF 文件", type: "info" });
        setTimeout(() => setToast(null), 3000);
        return;
      }
      setAttachments((prev) => [...prev, ...newFiles]);
    },
    [isLoading],
  );

  const removeAttachment = useCallback((index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  }, []);

  return (
    <div className="lucid-chat" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* Global Styles */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Manrope:wght@600;700;800&display=swap');
        
        .lucid-chat {
          --primary: #4a40e0;
          --primary-container: #9795ff;
          --on-primary: #f4f1ff;
          --secondary: #4647d3;
          --secondary-container: #cdcdff;
          --on-secondary-container: #2f2ebf;
          --tertiary: #006576;
          --tertiary-container: #53ddfc;
          --tertiary-fixed-dim: #40ceed;
          --on-tertiary: #def7ff;
          --surface: #f5f7f9;
          --surface-container-low: #eef1f3;
          --surface-container-high: #dfe3e6;
          --surface-container-lowest: #ffffff;
          --surface-variant: #d9dde0;
          --on-surface: #2c2f31;
          --on-surface-variant: #595c5e;
          --outline: #747779;
          --outline-variant: #abadaf;
        }
        
        .lucid-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .lucid-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .lucid-scrollbar::-webkit-scrollbar-thumb {
          background: var(--surface-variant);
          border-radius: 10px;
        }
        
        @keyframes lucid-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        
        .thinking-dots span {
          animation: lucid-float 1.4s ease-in-out infinite;
        }
        .thinking-dots span:nth-child(2) { animation-delay: 0.2s; }
        .thinking-dots span:nth-child(3) { animation-delay: 0.4s; }
        
        .lucid-glass {
          background: rgba(255, 255, 255, 0.7);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
        }
        
        .message-actions {
          opacity: 0;
          transition: opacity 0.2s ease;
        }
        .message-bubble:hover .message-actions {
          opacity: 1;
        }

        @keyframes fade-in {
          from { opacity: 0; transform: translate(-50%, -10px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        .animate-fade-in {
          animation: fade-in 0.2s ease-out;
        }
      `}</style>

      <ChatSidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        mobileMenuOpen={mobileMenuOpen}
        sidebarCollapsed={sidebarCollapsed}
        onCreateNewSession={createNewSession}
        onSwitchSession={switchSession}
        onEditTitle={handleEditTitle}
        onDeleteSession={handleDeleteSession}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
      />

      <main
        className="md:ml-[260px] min-h-screen flex flex-col"
        style={{ backgroundColor: colors.surface }}
      >
        <ChatHeader
          title={activeSession?.title || "New Chat"}
          sidebarCollapsed={sidebarCollapsed}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
          onEditTitle={() => {
            if (activeSessionId && activeSession) {
              setEditingId(activeSessionId);
              setEditTitle(activeSession.title || "");
            }
          }}
        />

        <ChatMessages
          messages={messages}
          status={status}
          formatTime={formatTime}
          getMessageTimestamp={getMessageTimestamp}
          getMessageContent={getMessageContent}
          messagesEndRef={messagesEndRef}
          onFilesDrop={handleFilesDrop}
          onCopy={handleCopy}
          onRegenerate={handleRegenerate}
        />

        <ChatInput
          isLoading={isLoading}
          deepThinking={deepThinking}
          searchMode={searchMode}
          sidebarCollapsed={sidebarCollapsed}
          textareaRef={textareaRef}
          attachments={attachments}
          onSubmit={handleSubmit}
          onKeyDown={handleKeyDown}
          onInput={handleInput}
          onStop={stop}
          onToggleDeepThinking={() => setDeepThinking((v) => !v)}
          onToggleSearchMode={() => setSearchMode((v) => !v)}
          onRemoveAttachment={removeAttachment}
        />
      </main>

      <ChatDialogs
        deleteDialogOpen={deleteDialogOpen}
        editingId={editingId}
        editTitle={editTitle}
        onCloseDeleteDialog={() => setDeleteDialogOpen(false)}
        onConfirmDelete={confirmDelete}
        onCloseEditDialog={() => setEditingId(null)}
        onSaveTitle={saveTitle}
        onEditTitleChange={setEditTitle}
      />

      {/* Toast */}
      {toast && (
        <div
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[70] px-6 py-3 rounded-full text-sm font-medium shadow-lg animate-fade-in"
          style={{
            backgroundColor:
              toast.type === "error"
                ? colors.error
                : colors["surface-container-high"],
            color: toast.type === "error" ? "#fff" : colors["on-surface"],
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewImage(null)}
        >
          <img
            src={previewImage}
            alt="preview"
            className="max-h-full max-w-full rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            onClick={() => setPreviewImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors"
          >
            <svg
              className="w-6 h-6"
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
      )}
    </div>
  );
}
