'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import type { TextAreaRef } from 'antd/es/input/TextArea';
import { useChat } from '@ai-sdk/react';
import {
  Layout,
  Menu,
  Button,
  Input,
  Avatar,
  Card,
  Typography,
  Space,
  Tooltip,
  Modal,
  Badge,
  Spin,
  theme,
  ConfigProvider,
} from 'antd';
import {
  PlusOutlined,
  MessageOutlined,
  DeleteOutlined,
  EditOutlined,
  SendOutlined,
  PauseCircleOutlined,
  BulbOutlined,
  ThunderboltOutlined,
  RobotOutlined,
  UserOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  GithubOutlined,
  BookOutlined,
} from '@ant-design/icons';
import { Markdown } from './Markdown';
import { ThinkBlock, extractReasoning } from './ThinkBlock';
import { ImageDisplay } from './ImageDisplay';

const { Sider, Content, Header } = Layout;
const { TextArea } = Input;
const { Text } = Typography;

interface ChatSession {
  id: string;
  title: string;
  messages: any[];
  createdAt: number;
  updatedAt: number;
}

export default function AntChat() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [deepThinking, setDeepThinking] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<TextAreaRef>(null);

  // 检测屏幕尺寸
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const { token } = theme.useToken();

  // 加载会话
  useEffect(() => {
    const saved = localStorage.getItem('chat-sessions');
    const savedActive = localStorage.getItem('chat-active-session');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as ChatSession[];
        setSessions(parsed);
        const targetId = savedActive && parsed.find(s => s.id === savedActive) 
          ? savedActive 
          : parsed[0]?.id || '';
        setActiveSessionId(targetId);
      } catch {
        createNewSession();
      }
    } else {
      createNewSession();
    }
  }, []);

  // 保存会话
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('chat-sessions', JSON.stringify(sessions));
      localStorage.setItem('chat-active-session', activeSessionId);
    }
  }, [sessions, activeSessionId]);

  const activeSession = sessions.find(s => s.id === activeSessionId);

  const { messages, sendMessage, status, stop, setMessages } = useChat({
    id: activeSessionId || 'default',
    messages: activeSession?.messages || [],
  });

  // 保存消息到会话
  useEffect(() => {
    if (activeSessionId && messages.length > 0 && status !== 'streaming' && status !== 'submitted') {
      setSessions(prev => prev
        .map(s => 
          s.id === activeSessionId 
            ? { ...s, messages, updatedAt: Date.now() }
            : s
        )
        .sort((a, b) => b.updatedAt - a.updatedAt)
      );
    }
  }, [messages, status, activeSessionId]);

  const createNewSession = useCallback(() => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: '新对话',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setMessages([]);
  }, [setMessages]);

  const switchSession = useCallback((session: ChatSession) => {
    setActiveSessionId(session.id);
    setMobileOpen(false);
  }, []);

  const handleDeleteSession = (id: string) => {
    setSessionToDelete(id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    if (sessionToDelete) {
      setSessions(prev => prev.filter(s => s.id !== sessionToDelete));
      if (activeSessionId === sessionToDelete) {
        const remaining = sessions.filter(s => s.id !== sessionToDelete);
        if (remaining.length > 0) {
          setActiveSessionId(remaining[0].id);
        } else {
          createNewSession();
        }
      }
    }
    setDeleteModalOpen(false);
    setSessionToDelete(null);
  };

  const handleEditTitle = (id: string, currentTitle: string) => {
    setEditingId(id);
    setEditTitle(currentTitle);
  };

  const saveTitle = () => {
    if (editingId && editTitle.trim()) {
      setSessions(prev => prev.map(s => 
        s.id === editingId ? { ...s, title: editTitle.trim() } : s
      ));
    }
    setEditingId(null);
    setEditTitle('');
  };

  const isLoading = status === 'streaming' || status === 'submitted';

  const handleSubmit = () => {
    const text = (textareaRef.current?.nativeElement as HTMLTextAreaElement | null)?.value;
    if (!text?.trim() || isLoading) return;
    
    sendMessage({ text: text.trim() });
    const el = textareaRef.current?.nativeElement as HTMLTextAreaElement | null;
    if (el) {
      el.value = '';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // 滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 构建菜单项
  const menuItems = sessions.map(session => ({
    key: session.id,
    icon: <MessageOutlined />,
    label: (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {session.title}
        </span>
        {session.id === activeSessionId && (
          <Space size={4} onClick={e => e.stopPropagation()}>
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEditTitle(session.id, session.title)}
            />
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={() => handleDeleteSession(session.id)}
            />
          </Space>
        )}
      </div>
    ),
    onClick: () => switchSession(session),
  }));

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#1677ff',
          borderRadius: 12,
        },
      }}
    >
      <Layout style={{ height: '100vh' }}>
        {/* 桌面端侧边栏 */}
        <Sider
          trigger={null}
          collapsible
          collapsed={collapsed}
          collapsedWidth={0}
          width={280}
          theme="light"
          style={{
            display: isMobile ? 'none' : 'block',
            boxShadow: '2px 0 8px rgba(0,0,0,0.05)',
            zIndex: 10,
          }}
        >
          <div style={{ padding: 16, borderBottom: '1px solid #f0f0f0' }}>
            <Space>
              <Avatar style={{ backgroundColor: '#1677ff' }} icon={<RobotOutlined />} />
              {!collapsed && <Text strong style={{ fontSize: 18 }}>AI 助手</Text>}
            </Space>
          </div>
          
          <div style={{ padding: 12 }}>
            <Button
              type="dashed"
              block
              icon={<PlusOutlined />}
              onClick={createNewSession}
            >
              新建对话
            </Button>
          </div>

          <Menu
            mode="inline"
            selectedKeys={[activeSessionId]}
            items={menuItems}
            style={{ borderRight: 0 }}
          />
        </Sider>

        {/* 移动端抽屉 */}
        <Modal
          open={mobileOpen}
          onCancel={() => setMobileOpen(false)}
          footer={null}
          width={280}
          style={{ top: 0, padding: 0 }}
          styles={{ body: { padding: 0, height: '80vh', overflow: 'auto' } }}
        >
          <div style={{ padding: 16, borderBottom: '1px solid #f0f0f0' }}>
            <Space>
              <Avatar style={{ backgroundColor: '#1677ff' }} icon={<RobotOutlined />} />
              <Text strong style={{ fontSize: 18 }}>AI 助手</Text>
            </Space>
          </div>
          
          <div style={{ padding: 12 }}>
            <Button
              type="dashed"
              block
              icon={<PlusOutlined />}
              onClick={createNewSession}
            >
              新建对话
            </Button>
          </div>

          <Menu
            mode="inline"
            selectedKeys={[activeSessionId]}
            items={menuItems}
          />
        </Modal>

        <Layout>
          {/* 顶部导航 */}
          <Header style={{ 
            background: '#fff', 
            padding: '0 24px',
            borderBottom: '1px solid #f0f0f0',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
          }}>
            <Button
              type="text"
              icon={<MenuUnfoldOutlined />}
              onClick={() => setMobileOpen(true)}
            />
            
            <Text strong style={{ fontSize: 16, flex: 1 }}>
              {activeSession?.title || '新对话'}
            </Text>

            <Space>
              <Button
                type={deepThinking ? 'primary' : 'default'}
                icon={<ThunderboltOutlined />}
                onClick={() => setDeepThinking(!deepThinking)}
                style={{ borderRadius: 20 }}
              >
                深度思考
              </Button>
              
              <Tooltip title="知识库">
                <Button type="text" icon={<BookOutlined />} href="/rag" />
              </Tooltip>
              
              <Tooltip title="GitHub">
                <Button type="text" icon={<GithubOutlined />} href="https://github.com" target="_blank" />
              </Tooltip>
            </Space>
          </Header>

          {/* 消息区域 */}
          <Content style={{ 
            overflow: 'auto', 
            background: '#f5f5f5',
            padding: '24px 0',
          }}>
            <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 24px' }}>
              {messages.length === 0 ? (
                <div style={{ 
                  height: '60vh', 
                  display: 'flex', 
                  flexDirection: 'column',
                  alignItems: 'center', 
                  justifyContent: 'center',
                  gap: 16,
                }}>
                  <Avatar size={64} style={{ backgroundColor: '#1677ff' }} icon={<RobotOutlined />} />
                  <Text strong style={{ fontSize: 24 }}>有什么可以帮你的？</Text>
                  <Text type="secondary">我是你的 AI 助手，可以帮你解答问题、创作内容、编写代码等</Text>
                </div>
              ) : (
                <Space direction="vertical" style={{ width: '100%' }} size={16}>
                  {messages.map((m, index) => (
                    <Card
                      key={m.id}
                      bordered={false}
                      style={{
                        background: m.role === 'user' ? '#1677ff' : '#fff',
                        borderRadius: 16,
                        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                      }}
                      bodyStyle={{ padding: 16 }}
                    >
                      {m.role === 'user' ? (
                        <div style={{ color: '#fff' }}>
                          <Text style={{ color: '#fff', fontSize: 15 }}>
                            {typeof m.content === 'string' ? m.content : ''}
                          </Text>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: 12 }}>
                          <Avatar style={{ backgroundColor: '#52c41a' }} icon={<RobotOutlined />} />
                          <div style={{ flex: 1 }}>
                            {(() => {
                              const { reasoning, text, isStreamingReasoning } = extractReasoning(m);
                              // 查找图像生成结果
                              const imageResult = m.parts?.find((p: any) => 
                                p.type === 'tool-result' && p.toolName === 'generateImage'
                              );
                              return (
                                <>
                                  {reasoning && (
                                    <div style={{ marginBottom: 12 }}>
                                      <ThinkBlock 
                                        content={reasoning} 
                                        isStreaming={isStreamingReasoning && index === messages.length - 1 && status === 'streaming'} 
                                      />
                                    </div>
                                  )}
                                  <div style={{ color: '#262626', lineHeight: 1.8 }}>
                                    <Markdown content={text || ''} />
                                  </div>
                                  {/* 使用 ImageDisplay 组件展示图片 */}
                                  {imageResult && (
                                    <div style={{ marginTop: 16 }}>
                                      <ImageDisplay
                                        imageUrl={imageResult.output?.imageUrl}
                                        prompt={imageResult.output?.prompt}
                                        isLoading={imageResult.output?.isGenerating || (!imageResult.output?.imageUrl && !imageResult.output?.error)}
                                        isError={!!imageResult.output?.error}
                                        errorMessage={imageResult.output?.error}
                                        onRetry={() => {
                                          if (imageResult.output?.prompt) {
                                            const text = (textareaRef.current?.nativeElement as HTMLTextAreaElement | null)?.value;
                                            if (textareaRef.current?.nativeElement) {
                                              (textareaRef.current.nativeElement as HTMLTextAreaElement).value = `重新生成: ${imageResult.output.prompt}`;
                                            }
                                            handleSubmit();
                                          }
                                        }}
                                      />
                                    </div>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      )}
                    </Card>
                  ))}

                  {isLoading && (
                    <Card bordered={false} style={{ borderRadius: 16 }}>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        <Avatar style={{ backgroundColor: '#52c41a' }} icon={<RobotOutlined />} />
                        <Spin size="small" />
                      </div>
                    </Card>
                  )}
                </Space>
              )}
              <div ref={messagesEndRef} />
            </div>
          </Content>

          {/* 输入区域 */}
          <div style={{ 
            padding: '16px 24px', 
            background: '#fff',
            borderTop: '1px solid #f0f0f0',
          }}>
            <div style={{ maxWidth: 800, margin: '0 auto' }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <TextArea
                  ref={textareaRef}
                  placeholder="输入消息，按 Enter 发送，Shift+Enter 换行..."
                  autoSize={{ minRows: 1, maxRows: 4 }}
                  onKeyDown={handleKeyDown}
                  disabled={isLoading}
                  style={{ 
                    borderRadius: 12,
                    resize: 'none',
                    padding: '12px 16px',
                  }}
                />
                <Button
                  type="primary"
                  size="large"
                  icon={isLoading ? <PauseCircleOutlined /> : <SendOutlined />}
                  onClick={isLoading ? stop : handleSubmit}
                  style={{ 
                    borderRadius: 12,
                    height: 'auto',
                    padding: '0 24px',
                  }}
                />
              </div>
              <Text type="secondary" style={{ display: 'block', textAlign: 'center', marginTop: 8, fontSize: 12 }}>
                AI 生成内容仅供参考，请核实重要信息
              </Text>
            </div>
          </div>
        </Layout>

        {/* 编辑标题弹窗 */}
        <Modal
          open={!!editingId}
          onCancel={() => setEditingId(null)}
          onOk={saveTitle}
          title="编辑会话名称"
        >
          <Input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onPressEnter={saveTitle}
            placeholder="输入会话名称"
          />
        </Modal>

        {/* 删除确认弹窗 */}
        <Modal
          open={deleteModalOpen}
          onCancel={() => setDeleteModalOpen(false)}
          onOk={confirmDelete}
          title="确认删除"
          okText="删除"
          cancelText="取消"
          okButtonProps={{ danger: true }}
        >
          <p>确定要删除这个会话吗？此操作无法撤销。</p>
        </Modal>
      </Layout>
    </ConfigProvider>
  );
}
