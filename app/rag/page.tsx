'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Markdown } from '../components/Markdown';
import { ThinkBlock, extractReasoning } from '../components/ThinkBlock';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useConfirmDialog } from '../components/ConfirmDialog';

interface Session {
  id: string;
  name: string;
  documentCount: number;
  createdAt: string;
  updatedAt: string;
}

interface Document {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadedAt: string;
  chunks: number;
}

export default function RAGPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editSessionName, setEditSessionName] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [activeTab, setActiveTab] = useState<'chat' | 'documents'>('chat');
  const [isDragging, setIsDragging] = useState(false);
  const dragCounterRef = useRef(0);

  // 确认对话框
  const deleteSessionConfirm = useConfirmDialog({
    title: '删除会话',
    description: '确定要删除这个会话吗？会话中的所有文档和聊天记录将被永久删除，此操作无法撤销。',
    confirmText: '删除',
    cancelText: '取消',
    confirmVariant: 'danger',
  });

  const deleteDocConfirm = useConfirmDialog({
    title: '删除文档',
    description: '确定要删除这个文档吗？此操作无法撤销。',
    confirmText: '删除',
    cancelText: '取消',
    confirmVariant: 'danger',
  });

  const clearChatConfirm = useConfirmDialog({
    title: '清空聊天记录',
    description: '确定要清空当前会话的所有聊天记录吗？此操作无法撤销。',
    confirmText: '清空',
    cancelText: '取消',
    confirmVariant: 'warning',
  });
  
  const [input, setInput] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // 快捷关键词
  const ALL_SUGGESTIONS = [
    '这份文档的核心观点是什么？',
    '请总结一下主要内容',
    '文档中提到了哪些关键数据？',
    '帮我找出重要的结论',
    '这个方案有哪些优缺点？',
    '请提取文档中的时间线',
    '文档的作者立场是什么？',
    '有哪些需要重点关注的地方？',
    '帮我生成一份阅读摘要',
    '文档中的方法论是什么？',
  ];

  const [suggestions, setSuggestions] = useState<string[]>([]);

  // 随机抽取 6 个关键词
  useEffect(() => {
    const shuffled = [...ALL_SUGGESTIONS].sort(() => Math.random() - 0.5);
    setSuggestions(shuffled.slice(0, 6));
  }, [activeSessionId]);

  // 通过 URL 参数传递 sessionId
  const getTransport = (sessionId: string) => new DefaultChatTransport({
    api: `/api/rag/chat?sessionId=${sessionId}`,
  });

  // 使用 key 强制在 sessionId 变化时重新创建 useChat
  const chat = useChat<any>({
    id: activeSessionId || 'default',
    transport: activeSessionId ? getTransport(activeSessionId) : undefined,
  });
  
  const messages = chat.messages;
  const sendMessage = chat.sendMessage;
  const status = chat.status;
  const chatError = chat.error;
  const setMessages = chat.setMessages;

  const isLoading = status === 'streaming' || status === 'submitted';

  // 控制关键词动画
  useEffect(() => {
    if (messages.length === 0 && activeTab === 'chat' && isInputFocused) {
      const timer = setTimeout(() => setShowSuggestions(true), 50);
      return () => clearTimeout(timer);
    } else {
      setShowSuggestions(false);
    }
  }, [messages, activeTab, isInputFocused]);

  useEffect(() => {
    fetch('/api/rag/sessions')
      .then(r => r.json())
      .then(data => {
        setSessions(data.sessions || []);
        if (data.sessions?.length > 0) {
          setActiveSessionId(data.sessions[0].id);
        }
      })
      .finally(() => setIsLoadingSessions(false));
  }, []);

  // 加载会话的消息
  useEffect(() => {
    if (activeSessionId) {
      loadDocuments();
      // 从 localStorage 加载消息
      const saved = localStorage.getItem(`rag-messages-${activeSessionId}`);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setMessages(parsed);
        } catch {
          setMessages([]);
        }
      } else {
        setMessages([]);
      }
    }
  }, [activeSessionId]);

  // 保存消息到 localStorage
  useEffect(() => {
    if (activeSessionId && messages.length > 0) {
      localStorage.setItem(`rag-messages-${activeSessionId}`, JSON.stringify(messages));
    }
  }, [messages, activeSessionId]);

  // 检测是否接近底部
  const isNearBottom = () => {
    const main = mainRef.current;
    if (!main) return true;
    return main.scrollHeight - main.scrollTop - main.clientHeight < 100;
  };

  // 处理手动滚动
  const handleScroll = () => {
    const nearBottom = isNearBottom();
    setIsAutoScrollEnabled(nearBottom);
    setShowScrollButton(!nearBottom);
  };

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

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, [input]);

  const createNewSession = async () => {
    const res = await fetch('/api/rag/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '新会话' }),
    });
    if (res.ok) {
      const data = await res.json();
      setSessions(prev => [data.session, ...prev]);
      setActiveSessionId(data.session.id);
    }
  };

  const deleteSession = async (id: string) => {
    const confirmed = await deleteSessionConfirm.confirm();
    if (!confirmed) return;
    const res = await fetch(`/api/rag/sessions?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      // 删除对应的 localStorage 消息
      localStorage.removeItem(`rag-messages-${id}`);
      setSessions(prev => {
        const filtered = prev.filter(s => s.id !== id);
        if (id === activeSessionId && filtered.length > 0) {
          setActiveSessionId(filtered[0].id);
        } else if (filtered.length === 0) {
          setActiveSessionId('');
          setMessages([]);
        }
        return filtered;
      });
    }
  };

  const renameSession = async (id: string) => {
    if (!editSessionName.trim()) {
      setEditingSessionId(null);
      return;
    }
    const res = await fetch(`/api/rag/sessions?id=${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editSessionName.trim() }),
    });
    if (res.ok) {
      setSessions(prev => prev.map(s => 
        s.id === id ? { ...s, name: editSessionName.trim() } : s
      ));
    }
    setEditingSessionId(null);
  };

  const loadDocuments = async () => {
    if (!activeSessionId) return;
    setIsLoadingDocs(true);
    const res = await fetch(`/api/rag/documents?sessionId=${activeSessionId}`);
    if (res.ok) {
      const data = await res.json();
      setDocuments(data.documents || []);
      // 同时更新侧边栏的文档计数
      setSessions(prev => prev.map(s => 
        s.id === activeSessionId 
          ? { ...s, documentCount: data.documents?.length || 0 }
          : s
      ));
    }
    setIsLoadingDocs(false);
  };

  const uploadFiles = async (files: FileList | null) => {
    if (!files || !activeSessionId) return;

    setIsUploading(true);
    setUploadError('');

    for (const file of Array.from(files)) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('sessionId', activeSessionId);

      const res = await fetch('/api/rag/upload', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok) setUploadError(data.error || '上传失败');
      else await loadDocuments();
    }

    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    await uploadFiles(e.target.files);
  };

  // 拖拽上传处理 - 使用计数器避免子元素闪烁问题
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current++;
    if (dragCounterRef.current === 1) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current--;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setIsDragging(false);
    
    if (isUploading || !activeSessionId) return;
    
    const files = e.dataTransfer.files;
    console.log(files)
    const allowedTypes = ['.pdf', '.doc', '.docx', '.txt', '.md'];
    const filteredFiles = Array.from(files).filter(file => {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      return allowedTypes.includes(ext);
    });
    
    if (filteredFiles.length === 0) {
      setUploadError('请上传支持的文件格式：PDF、Word、TXT、Markdown');
      return;
    }
    
    const dataTransfer = new DataTransfer();
    filteredFiles.forEach(file => dataTransfer.items.add(file));
    await uploadFiles(dataTransfer.files);
  };

  const deleteDocument = async (id: string) => {
    const confirmed = await deleteDocConfirm.confirm();
    if (!confirmed || !activeSessionId) return;
    await fetch(`/api/rag/documents?sessionId=${activeSessionId}&id=${id}`, { method: 'DELETE' });
    await loadDocuments();
  };

  const handleSubmit = async (e: React.FormEvent, text?: string) => {
    e.preventDefault();
    const target = text || input;
    if (!target.trim() || isLoading || !activeSessionId) return;
    
    console.log('[RAG] 发送消息，当前会话:', activeSessionId);
    console.log('[RAG] 当前文档数:', documents.length);
    
    setInput('');
    await sendMessage({ text: target.trim() });
  };

  const getMessageContent = (m: any): string => {
    if (!m) return '';
    if (m.content) return m.content;
    if (m.parts) return m.parts.filter((p: any) => p.type === 'text').map((p: any) => p.text).join('');
    return '';
  };

  const activeSession = sessions.find(s => s.id === activeSessionId);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* 侧边栏 - 与首页一致 */}
      <aside className={`shrink-0 bg-gray-900 text-white flex flex-col transition-all duration-300 ease-in-out overflow-hidden ${sidebarOpen ? 'w-64 opacity-100' : 'w-0 opacity-0'}`}>
        {/* Logo */}
        <div className="p-4 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-teal-600 rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <div>
                <h1 className="font-semibold text-white">知识库</h1>
                <p className="text-xs text-gray-400">基于文档的智能问答</p>
              </div>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            </button>
          </div>
        </div>

        {/* 新建会话 */}
        <div className="p-4">
          <button onClick={createNewSession} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 active:bg-green-800 rounded-xl transition-all font-medium shadow-lg shadow-green-900/20">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            新建知识库
          </button>
        </div>

        {/* 会话列表 */}
        <div className="flex-1 overflow-y-auto py-2 px-2">
          <div className="text-xs text-gray-500 uppercase tracking-wider px-3 mb-2 font-medium">知识库列表</div>
          {isLoadingSessions ? (
            <div className="text-center py-4 text-gray-400">加载中...</div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-4 text-gray-500 text-sm">暂无知识库</div>
          ) : (
            sessions.map(s => (
              <div key={s.id} onClick={() => setActiveSessionId(s.id)} className={`group mb-1 px-3 py-3 rounded-xl cursor-pointer transition-all duration-200 ${s.id === activeSessionId ? 'bg-gray-800 shadow-md' : 'hover:bg-gray-800/50'}`}>
                <div className="flex items-start gap-3">
                  <span className="text-lg">📚</span>
                  <div className="flex-1 min-w-0">
                    {editingSessionId === s.id ? (
                      <input value={editSessionName} onChange={e => setEditSessionName(e.target.value)} onBlur={() => renameSession(s.id)} onKeyDown={e => { if (e.key === 'Enter') renameSession(s.id); if (e.key === 'Escape') setEditingSessionId(null); }} onClick={e => e.stopPropagation()} autoFocus className="w-full px-2 py-1 bg-gray-700 rounded-lg text-sm outline-none border border-gray-600 focus:border-green-500 text-white" />
                    ) : (
                      <>
                        <p className="text-sm font-medium text-gray-100 truncate">{s.name}</p>
                        <p className="text-xs text-gray-500 mt-1">{s.documentCount} 个文档</p>
                      </>
                    )}
                  </div>
                  {s.id === activeSessionId && editingSessionId !== s.id && (
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={e => { e.stopPropagation(); setEditingSessionId(s.id); setEditSessionName(s.name); }} className="p-1.5 text-gray-400 hover:text-green-400 hover:bg-gray-700 rounded-lg transition-colors">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                      </button>
                      <button onClick={e => { e.stopPropagation(); deleteSession(s.id); }} className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-700 rounded-lg transition-colors">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* 底部 */}
        <div className="p-4 border-t border-gray-800">
          <div className="text-xs text-gray-500 text-center">共 {sessions.length} 个知识库</div>
        </div>
      </aside>

      {/* 展开按钮 */}
      <button onClick={() => setSidebarOpen(true)} className={`fixed left-4 top-2 z-30 p-2.5 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-all duration-300 shadow-lg ${sidebarOpen ? 'opacity-0 pointer-events-none -translate-x-4' : 'opacity-100 pointer-events-auto translate-x-0'}`}>
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* 主内容区 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 头部 - 与首页一致 */}
        <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8" />
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-teal-600 rounded-lg flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <h1 className="font-semibold text-gray-900">{activeSession?.name || '知识库'}</h1>
              </div>
            </div>

            <nav className="flex items-center gap-1">
              <Link href="/chat" className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all">← 返回聊天</Link>
              <div className="w-px h-4 bg-gray-300 mx-1" />
              {activeSession && (
                <>
                  <button onClick={() => setActiveTab('chat')} className={`px-3 py-1.5 text-sm rounded-lg transition-all ${activeTab === 'chat' ? 'bg-green-100 text-green-700 font-medium' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}>问答</button>
                  <button onClick={() => setActiveTab('documents')} className={`px-3 py-1.5 text-sm rounded-lg transition-all ${activeTab === 'documents' ? 'bg-green-100 text-green-700 font-medium' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}>文档</button>
                  <div className="w-px h-4 bg-gray-300 mx-1" />
                  <button 
                    onClick={async () => {
                      const confirmed = await clearChatConfirm.confirm();
                      if (confirmed) {
                        setMessages([]);
                        localStorage.removeItem(`rag-messages-${activeSessionId}`);
                      }
                    }} 
                    className="px-3 py-1.5 text-sm text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    title="清空聊天记录"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </>
              )}
            </nav>
          </div>
        </header>

        {/* 主内容 */}
        <main ref={mainRef} onScroll={handleScroll} className="flex-1 overflow-y-auto relative">
          <div className="max-w-3xl mx-auto px-4 py-6">
            {!activeSession ? (
              <div className="flex flex-col items-center justify-center h-[60vh] text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-teal-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
                  <span className="text-white text-2xl">📚</span>
                </div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">欢迎使用知识库</h2>
                <p className="text-gray-500 max-w-sm mb-6">请先创建一个知识库会话，然后上传文档开始问答</p>
                <button onClick={createNewSession} className="px-6 py-2.5 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors font-medium">创建知识库</button>
              </div>
            ) : activeTab === 'chat' ? (
              <div className="space-y-6">
                {/* 消息列表 */}
                <div className="space-y-6 min-h-[50vh]">
                  {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-[40vh] text-center">
                      <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-teal-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
                        <span className="text-white text-2xl">🤖</span>
                      </div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-2">有什么可以帮你的吗？</h2>
                      <p className="text-gray-500 max-w-sm">
                        {documents.length === 0 
                          ? '请先切换到"文档"标签页上传文档' 
                          : '我已经学习了上传的文档内容，可以帮你解答相关问题'}
                      </p>
                    </div>
                  )}
                  
                  {messages.map((m, i) => (
                    <div key={m.id || i} className={`flex gap-4 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                      <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm ${m.role === 'user' ? 'bg-blue-500 text-white' : 'bg-gradient-to-br from-green-500 to-teal-600 text-white'}`}>
                        {m.role === 'user' ? '👤' : '🤖'}
                      </div>
                      <div className={`group relative max-w-[80%] ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                        <div className={`px-4 py-3 rounded-2xl ${m.role === 'user' ? 'bg-blue-500 text-white rounded-br-md' : 'bg-white border border-gray-200 text-gray-800 rounded-bl-md shadow-sm'}`}>
                          {m.role === 'assistant' && (() => {
                            const { reasoning, text, isStreamingReasoning } = extractReasoning(m);
                            const isLastMessage = i === messages.length - 1;
                            const isStreamingLast = isLastMessage && status === 'streaming';
                            
                            return (
                              <>
                                {reasoning && (
                                  <div className="mb-4">
                                    <ThinkBlock 
                                      content={reasoning} 
                                      isStreaming={isStreamingReasoning && isStreamingLast} 
                                    />
                                  </div>
                                )}
                                <div className="leading-relaxed">
                                  <Markdown content={text || getMessageContent(m)} />
                                </div>
                              </>
                            );
                          })()}
                          {m.role === 'user' && (
                            <div className="leading-relaxed">
                              <Markdown content={getMessageContent(m)} />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {/* 只在等待 AI 开始响应时显示 loading（最后一条是用户消息） */}
                  {isLoading && messages[messages.length - 1]?.role === 'user' && (
                    <div className="flex gap-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                        <svg
                          className="w-5 h-5 text-green-600 animate-spin"
                          fill="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 18a8 8 0 110-16 8 8 0 010 16z"
                            opacity=".3"
                          />
                          <path d="M12 2a10 10 0 0110 10h-2a8 8 0 00-8-8V2z" />
                        </svg>
                      </div>
                      <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                        <div className="flex items-center gap-2">
                          <div className="flex gap-1">
                            <span className="w-2 h-2 bg-green-500 rounded-full animate-bounce" />
                            <span className="w-2 h-2 bg-green-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                            <span className="w-2 h-2 bg-green-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {chatError && (
                    <div className="flex gap-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-red-500 flex items-center justify-center text-sm text-white">⚠️</div>
                      <div className="bg-red-50 border border-red-200 rounded-2xl rounded-bl-md px-4 py-3">
                        <p className="text-sm text-red-700">{chatError.message}</p>
                      </div>
                    </div>
                  )}
                  
                  <div ref={messagesEndRef} />
                </div>

                {/* 滚动到底部按钮 */}
                {showScrollButton && (
                  <button
                    onClick={() => {
                      setIsAutoScrollEnabled(true);
                      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="fixed bottom-28 right-8 z-20 p-2 bg-white border border-gray-200 rounded-full shadow-lg hover:bg-gray-50 transition-all"
                    title="回到底部"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                    </svg>
                  </button>
                )}

                {/* 输入区域 */}
                <div className="sticky bottom-0 bg-white border-t border-gray-200 px-4 py-4 -mx-4 shadow-[0_-8px_20px_-4px_rgba(0,0,0,0.12)]">
                      {/* 渐变遮挡层 */}
                      <div className="absolute left-0 right-0 bottom-full h-8 bg-gradient-to-t from-white to-transparent pointer-events-none" />
                  <form onSubmit={handleSubmit} className="relative">
                    {/* 快捷关键词 */}
                    {messages.length === 0 && documents.length > 0 && (
                      <div className="absolute left-0 right-0 bottom-full mb-2 flex flex-wrap gap-2 justify-center pointer-events-none">
                        {suggestions.map((suggestion, index) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={(e) => handleSubmit(e as unknown as React.FormEvent, suggestion)}
                            disabled={isLoading}
                            className={`px-3 py-1.5 text-sm bg-white/95 backdrop-blur-sm text-green-600 border border-green-100 rounded-full shadow-sm hover:bg-green-50 hover:border-green-200 hover:shadow-md transition-all duration-300 ease-out pointer-events-auto ${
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
                    <textarea ref={textareaRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSubmit(e))} onFocus={() => { if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current); setIsInputFocused(true); }} onBlur={() => { blurTimeoutRef.current = setTimeout(() => setIsInputFocused(false), 150); }} placeholder={documents.length === 0 ? "请先上传文档..." : "基于知识库提问..."} disabled={isLoading || documents.length === 0} rows={1} className="w-full pl-4 pr-14 py-3.5 bg-gray-100 border-0 rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:bg-white transition-all disabled:opacity-60 text-gray-900 placeholder:text-gray-500" style={{ minHeight: '52px', maxHeight: '200px' }} />
                    <button type="submit" disabled={!input.trim() || isLoading || documents.length === 0} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-green-500 text-white rounded-xl hover:bg-green-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                    </button>
                  </form>

                  <p className="text-center text-xs text-gray-400 mt-2">
                    {documents.length === 0 ? '请先切换到"文档"标签页上传文档' : `已加载 ${documents.length} 个文档，AI 将基于这些内容回答`}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* 上传区域 */}
                <div 
                  onClick={() => !isUploading && fileInputRef.current?.click()} 
                  onDragEnter={handleDragEnter}
                  onDragLeave={handleDragLeave}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-2xl p-12 text-center transition-all cursor-pointer group ${
                    isUploading ? 'opacity-60 cursor-not-allowed' : 
                    isDragging ? 'border-green-500 bg-green-50 scale-[1.02]' : 'border-gray-300 hover:border-green-500 hover:bg-green-50/50'
                  }`}
                >
                  <input ref={fileInputRef} type="file" multiple accept=".pdf,.doc,.docx,.txt,.md" onChange={handleFileUpload} disabled={isUploading} className="hidden" />
                  <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                    {isUploading ? (
                      <svg className="w-8 h-8 text-green-600 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                    ) : (
                      <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    )}
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">{isUploading ? '正在处理...' : '上传文档'}</h3>
                  <p className="text-sm text-gray-500 mb-4">支持 PDF、Word、TXT、Markdown 格式</p>
                  <p className="text-xs text-gray-400">点击或拖拽文件到此处</p>
                </div>

                {uploadError && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                    <pre className="text-sm text-red-700 whitespace-pre-wrap font-sans">{uploadError}</pre>
                  </div>
                )}

                {/* 文档列表 */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900">文档列表</h3>
                    <span className="text-sm text-gray-500">共 {documents.length} 个文档</span>
                  </div>

                  {isLoadingDocs ? (
                    <div className="p-12 text-center">
                      <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin mx-auto" />
                      <p className="text-gray-500 mt-4">加载中...</p>
                    </div>
                  ) : documents.length === 0 ? (
                    <div className="p-12 text-center">
                      <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <p className="text-gray-500">暂无文档，请上传文件</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-200">
                      {documents.map(doc => (
                        <div key={doc.id} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-500 rounded-xl flex items-center justify-center text-white text-xs font-bold">{doc.type}</div>
                            <div>
                              <h4 className="font-semibold text-gray-900">{doc.name}</h4>
                              <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                                <span>{doc.size}</span>
                                <span>·</span>
                                <span>{doc.chunks} 个片段</span>
                                <span>·</span>
                                <span>{new Date(doc.uploadedAt).toLocaleDateString('zh-CN')}</span>
                              </div>
                            </div>
                          </div>
                          <button onClick={() => deleteDocument(doc.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* 确认对话框 */}
      {deleteSessionConfirm.dialog}
      {deleteDocConfirm.dialog}
      {clearChatConfirm.dialog}
    </div>
  );
}
