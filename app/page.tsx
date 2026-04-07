'use client';

import { useChat } from '@ai-sdk/react';
import { useRef, useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Markdown } from './components/Markdown';
import { ThinkBlock, extractReasoning } from './components/ThinkBlock';

// 会话类型定义
interface ChatSession {
  id: string;
  title: string;
  messages: any[];
  createdAt: number;
  updatedAt: number;
}

export default function Chat() {
  // 所有会话
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  // 当前活跃会话ID
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  // 侧边栏折叠状态
  const [sidebarOpen, setSidebarOpen] = useState(true);
  // 输入框状态
  const [input, setInput] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);
  // 深度思考模式
  const [deepThinking, setDeepThinking] = useState(false);
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  // 编辑标题状态
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentAssistantMessageRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // 快捷关键词
  const ALL_SUGGESTIONS = [
    '帮我写一段 React 组件代码',
    '解释一下什么是 RAG',
    '用 Python 写一个爬虫示例',
    '帮我优化这段代码的性能',
    '帮我查一下上海的天气',
    '讲一个程序员笑话',
    '什么是微前端架构',
    '帮我写一封求职邮件',
    '推荐几本技术书籍',
    '如何学习 TypeScript',
    '写一首关于春天的诗',
    '帮我制定一个健身计划',
  ];

  const [suggestions, setSuggestions] = useState<string[]>([]);

  // 随机抽取 6 个关键词
  useEffect(() => {
    const shuffled = [...ALL_SUGGESTIONS].sort(() => Math.random() - 0.5);
    setSuggestions(shuffled.slice(0, 5));
  }, [activeSessionId]);

  // 从 localStorage 加载会话
  useEffect(() => {
    const saved = localStorage.getItem('chat-sessions');
    const savedActive = localStorage.getItem('chat-active-session');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as ChatSession[];
        setSessions(parsed);
        let targetSessionId = savedActive;
        if (!targetSessionId || !parsed.find((s) => s.id === targetSessionId)) {
          targetSessionId = parsed.length > 0 ? parsed[0].id : '';
        }
        setActiveSessionId(targetSessionId);
      } catch {
        createNewSession();
      }
    } else {
      createNewSession();
    }
  }, []);

  // 保存到 localStorage
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('chat-sessions', JSON.stringify(sessions));
    }
  }, [sessions]);

  // 获取当前会话
  const activeSession = sessions.find((s) => s.id === activeSessionId);

  // 获取消息内容的辅助函数
  const getMessageContent = useCallback((message: any): string => {
    if (!message) return '';
    if (message.content) return message.content;
    if (message.parts) {
      return message.parts
        .filter((part: any) => part.type === 'text')
        .map((part: any) => part.text)
        .join('');
    }
    return '';
  }, []);

  // useChat hook - 使用当前会话的消息，id 用于切换会话时重置状态
  const {
    messages,
    sendMessage,
    status,
    stop,
    error,
    setMessages,
  } = useChat({
    id: activeSessionId || 'default', // 切换会话时强制重置 useChat 状态
    messages: activeSession?.messages || [],
  });

  // 当消息流完成或出错时，保存消息到当前会话
  useEffect(() => {
    if (activeSessionId && messages.length > 0 && status !== 'streaming' && status !== 'submitted') {
      setSessions((prev) =>
        prev
          .map((s) =>
            s.id === activeSessionId
              ? { ...s, messages: messages, updatedAt: Date.now() }
              : s
          )
          .sort((a, b) => b.updatedAt - a.updatedAt)
      );
    }
  }, [messages, status, activeSessionId]);

  // 控制关键词动画
  useEffect(() => {
    if (messages.length === 0 && isInputFocused) {
      const timer = setTimeout(() => setShowSuggestions(true), 50);
      return () => clearTimeout(timer);
    } else {
      setShowSuggestions(false);
    }
  }, [messages, isInputFocused]);

  // 创建新会话
  const createNewSession = useCallback(() => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: '新会话',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setMessages([]);
    setInput('');
  }, [setMessages]);

  // 保存标题
  const saveTitle = useCallback(() => {
    if (editingId && editTitle.trim()) {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === editingId ? { ...s, title: editTitle.trim() } : s
        )
      );
    }
    setEditingId(null);
  }, [editingId, editTitle]);

  // 自动调整 textarea 高度
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, [input]);

  const isLoading = status === 'streaming' || status === 'submitted';

  const handleSubmit = async (e: React.FormEvent, text?: string) => {
    e.preventDefault();
    const target = text || input;
    if (!target.trim() || isLoading) return;

    setInput('');
    sendMessage({ text: target.trim() }, { body: { data: { deepThinking } } });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // 复制消息内容
  const copyMessage = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
    } catch (err) {
      console.error('复制失败:', err);
    }
  };

  // 检测是否接近底部
  const isNearBottom = useCallback(() => {
    const main = mainRef.current;
    if (!main) return true;
    return main.scrollHeight - main.scrollTop - main.clientHeight < 100;
  }, []);

  // 处理手动滚动
  const handleScroll = useCallback(() => {
    const nearBottom = isNearBottom();
    setIsAutoScrollEnabled(nearBottom);
    setShowScrollButton(!nearBottom);
  }, [isNearBottom]);

  // 切换会话
  const switchSession = useCallback((session: ChatSession) => {
    setActiveSessionId(session.id);
    setInput('');
    // 注意：id 变化会自动触发 useChat 重置状态和加载 initialMessages
  }, []);


  // 消息变化时自动滚动
  useEffect(() => {
    if (isAutoScrollEnabled) {
      messagesEndRef.current?.scrollIntoView({
        behavior: status === 'streaming' ? 'instant' : 'smooth'
      });
    }
  }, [messages, status, isAutoScrollEnabled]);

  // 流式输出期间持续滚动
  useEffect(() => {
    if (status !== 'streaming' || !isAutoScrollEnabled) return;

    const interval = setInterval(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'instant' });
    }, 150);

    return () => clearInterval(interval);
  }, [status, isAutoScrollEnabled]);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* 侧边栏 */}
      <aside
        className={`shrink-0 bg-gray-900 text-white flex flex-col transition-all duration-300 ease-in-out overflow-hidden ${sidebarOpen ? 'w-64 opacity-100' : 'w-0 opacity-0'
          }`}
      >
        {/* Logo区域 */}
        <div className="p-4 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <span className="text-white text-lg font-bold">AI</span>
              </div>
              <div>
                <h1 className="font-semibold text-white">YOYO助手</h1>
                <p className="text-xs text-gray-400">多会话AI聊天</p>
              </div>
            </div>
            {/* 桌面端收起按钮 */}
            <button
              onClick={() => setSidebarOpen(false)}
              className="hidden md:flex p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
              title="收起侧边栏"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            </button>
          </div>
        </div>

        {/* 新建会话按钮 */}
        <div className="p-4">
          <button
            onClick={createNewSession}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl transition-all font-medium shadow-lg shadow-blue-900/20"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            新建会话
          </button>
        </div>

        {/* 会话列表 */}
        <div className="flex-1 overflow-y-auto py-2 px-2">
          <div className="text-xs text-gray-500 uppercase tracking-wider px-3 mb-2 font-medium">
            历史会话
          </div>
          {sessions.map((session) => (
            <div
              key={session.id}
              onClick={() => switchSession(session)}
              className={`group mb-1 px-3 py-3 rounded-xl cursor-pointer transition-all duration-200 ${session.id === activeSessionId
                ? 'bg-gray-800 shadow-md'
                : 'hover:bg-gray-800/50'
                }`}
            >
              <div className="flex items-start gap-3">
                <span className="text-lg">💬</span>
                <div className="flex-1 min-w-0">
                  {editingId === session.id ? (
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={saveTitle}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveTitle();
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      autoFocus
                      className="w-full px-2 py-1 bg-gray-700 rounded-lg text-sm outline-none border border-gray-600 focus:border-blue-500"
                    />
                  ) : (
                    <>
                      <p className="text-sm font-medium text-gray-100 truncate">
                        {session.title}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(session.updatedAt).toLocaleDateString('zh-CN', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 底部信息 */}
        <div className="p-4 border-t border-gray-800">
          <div className="text-xs text-gray-500 text-center">
            共 {sessions.length} 个会话
          </div>
        </div>
      </aside>

      {/* 悬浮展开按钮（侧边栏收起时显示） */}
      <button
        onClick={() => setSidebarOpen(true)}
        className={`fixed left-4 top-2 z-30 p-2.5 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-all duration-300 shadow-lg ${sidebarOpen ? 'opacity-0 pointer-events-none -translate-x-4' : 'opacity-100 pointer-events-auto translate-x-0'
          }`}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* 主内容区 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 头部导航 */}
        <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* 占位，给悬浮按钮留空间 */}
              <div className="w-8" />
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white text-sm font-bold">AI</span>
                </div>
                <h1 className="font-semibold text-gray-900">YOYO助手</h1>
              </div>
            </div>

            {/* 右侧导航 */}
            <nav className="flex items-center gap-1">
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all duration-200"
                title="GitHub"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
                <span className="hidden sm:inline">GitHub</span>
              </a>
              <a
                href="https://juejin.cn"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all duration-200"
                title="博客"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                </svg>
                <span className="hidden sm:inline">博客</span>
              </a>
              <div className="w-px h-4 bg-gray-300 mx-1" />
              <Link
                href="/rag"
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
                title="RAG 知识库"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <span className="hidden sm:inline">知识库</span>
              </Link>
              <div className="w-px h-4 bg-gray-300 mx-1" />
              <Link
                href="/copilot"
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all duration-200"
                title="CopilotKit AI 助手"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                <span className="hidden sm:inline">AI助手</span>
              </Link>
              <div className="w-px h-4 bg-gray-300 mx-1" />
              <Link
                href="/me"
                className="flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm font-medium rounded-full hover:from-blue-600 hover:to-purple-600 hover:shadow-lg hover:shadow-blue-500/25 hover:scale-105 transition-all duration-300 group"
              >
                <svg className="w-4 h-4 group-hover:rotate-12 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>关于我</span>
              </Link>
            </nav>
          </div>
        </header>

        {/* 消息列表 */}
        <main ref={mainRef} onScroll={handleScroll} className="flex-1 overflow-y-auto relative">
          <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[50vh] text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
                  <span className="text-white text-2xl">🤖</span>
                </div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                  有什么可以帮你的吗？
                </h2>
                <p className="text-gray-500 max-w-sm">
                  我是通义千问 AI 助手，可以帮你解答问题、创作内容、编写代码等
                </p>
              </div>
            ) : (
              messages.map((m, index) => (
                <div
                  key={m.id}
                  ref={
                    m.role === 'assistant' && index === messages.length - 1
                      ? currentAssistantMessageRef
                      : null
                  }
                  className={`flex gap-4 ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                    }`}
                >
                  {/* 头像 */}
                  <div
                    className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm ${m.role === 'user'
                      ? 'bg-blue-500 text-white'
                      : 'bg-gradient-to-br from-green-500 to-teal-600 text-white'
                      }`}
                  >
                    {m.role === 'user' ? '👤' : '🤖'}
                  </div>

                  {/* 消息内容 */}
                  <div
                    className={`group relative ${m.role === 'user'
                      ? 'max-w-[80%] items-end'
                      : 'w-[80%] items-start'
                      }`}
                  >
                    <div
                      className={`px-4 py-3 rounded-2xl ${m.role === 'user'
                        ? 'bg-blue-500 text-white rounded-br-md'
                        : 'bg-white border border-gray-200 text-gray-800 rounded-bl-md shadow-sm'
                        }`}
                    >
                      {m.role === 'assistant' && (() => {
                        const { reasoning, text, isStreamingReasoning } = extractReasoning(m);
                        return (
                          <>
                            {reasoning !== null && (
                              <ThinkBlock content={reasoning} isStreaming={isStreamingReasoning && index === messages.length - 1 && status === 'streaming'} />
                            )}
                            <div className="leading-relaxed">
                              <Markdown content={text || getMessageContent(m)} />
                            </div>
                            {/* 输入中指示器 */}
                            {index === messages.length - 1 &&
                              status === 'streaming' &&
                              reasoning === null && (
                                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-gray-100">
                                  <div className="flex gap-0.5">
                                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-bounce"></span>
                                  </div>
                                  <span className="text-xs text-gray-400">输入中</span>
                                </div>
                              )}
                          </>
                        );
                      })()}
                      {m.role === 'user' && (
                        <div className="leading-relaxed">
                          <Markdown content={getMessageContent(m)} />
                        </div>
                      )}
                    </div>

                    {/* 复制按钮 */}
                    <button
                      onClick={() => copyMessage(getMessageContent(m))}
                      className={`absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-md bg-gray-100 hover:bg-gray-200 ${m.role === 'user' ? '-left-10' : '-right-10'
                        }`}
                      title="复制"
                    >
                      <svg
                        className="w-4 h-4 text-gray-600"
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
                    </button>
                  </div>
                </div>
              ))
            )}

            {/* 思考中指示器 */}
            {status === 'submitted' && messages[messages.length - 1]?.role === 'user' && (
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-sm text-white">
                  🤖
                </div>
                <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                    </div>
                    <span className="text-sm text-gray-500">思考中...</span>
                  </div>
                </div>
              </div>
            )}

            {/* 错误提示 */}
            {error && (
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-red-500 flex items-center justify-center text-sm text-white">
                  ⚠️
                </div>
                <div className="bg-red-50 border border-red-200 rounded-2xl rounded-bl-md px-4 py-3 text-red-700">
                  <p className="text-sm font-medium">出错了</p>
                  <p className="text-sm mt-1">{error.message}</p>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </main>

        {/* 滚动到底部按钮 */}
        {showScrollButton && (
          <button
            onClick={() => {
              setIsAutoScrollEnabled(true);
              messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="fixed bottom-35 right-10 z-20 p-2 bg-white border border-gray-200 rounded-full shadow-lg hover:bg-gray-50 transition-all"
            title="回到底部"
          >
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </button>
        )}

        {/* 输入区域 */}
        <footer className="sticky bottom-0 bg-white border-t border-gray-200 px-4 py-4 shadow-[0_0px_42px_0px_rgba(0,0,0,0.16)]">
          {/* 渐变遮挡层 */}
          <div className="absolute left-0 right-0 bottom-full h-8 bg-gradient-to-t from-white to-transparent pointer-events-none" />
          <div className="max-w-4xl mx-auto">
            <form onSubmit={handleSubmit} className="relative">
              {/* 快捷关键词 */}
              {messages.length === 0 && (
                <div className="absolute left-0 right-0 bottom-20 mb-2 flex flex-wrap gap-2 justify-center pointer-events-none">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={(e) => handleSubmit(e as unknown as React.FormEvent, suggestion)}
                      disabled={isLoading}
                      className={`px-3 py-1.5 cursor-pointer text-sm bg-white/95 backdrop-blur-sm text-blue-600 border border-blue-100 rounded-full shadow-sm hover:bg-blue-50 hover:border-blue-200 hover:shadow-md transition-all duration-300 ease-out pointer-events-auto ${
                        showSuggestions
                          ? 'opacity-100 translate-y-0 scale-100'
                          : 'opacity-0 translate-y-2 scale-95'
                      }`}
                      style={{ transitionDelay: `${index * 60}ms` }}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => {
                  if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
                  setIsInputFocused(true);
                }}
                onBlur={() => {
                  blurTimeoutRef.current = setTimeout(() => setIsInputFocused(false), 150);
                }}
                placeholder="输入消息，按 Enter 发送，Shift+Enter 换行..."
                disabled={isLoading}
                rows={1}
                className="w-full pl-4 pr-24 py-3.5 bg-gray-100 border-0 rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all disabled:opacity-60 text-gray-900 placeholder:text-gray-500"
                style={{ minHeight: '52px', maxHeight: '200px' }}
              />

              {/* 按钮组 */}
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {/* 停止按钮 */}
                {isLoading && (
                  <button
                    type="button"
                    onClick={stop}
                    className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                    title="停止生成"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    </svg>
                  </button>
                )}

                {/* 发送按钮 */}
                <button
                  type="submit"
                  disabled={(!input.trim() && !isLoading) || isLoading}
                  className="p-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                    />
                  </svg>
                </button>
              </div>
            </form>

            {/* 底部工具栏 */}
            <div className="grid grid-cols-3 items-center mt-2">
              {/* 深度思考切换 */}
              <button
                type="button"
                onClick={() => setDeepThinking(!deepThinking)}
                className={`flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-all w-fit ${
                  deepThinking
                    ? 'bg-purple-100 text-purple-700 border border-purple-200'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100 border border-transparent'
                }`}
                title={deepThinking ? '深度思考已开启' : '深度思考已关闭'}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {deepThinking ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  )}
                </svg>
                <span>深度思考</span>
                {deepThinking && <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse flex-shrink-0" />}
              </button>

              {/* 提示文字 */}
              <p className="text-xs text-gray-400 text-center">
                AI 生成内容仅供参考，请核实重要信息
              </p>

              {/* 右侧占位保持平衡 */}
              <div className="flex justify-end">
                <div className="w-20" />
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
