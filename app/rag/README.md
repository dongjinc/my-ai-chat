# RAG 知识库功能

基于向量检索的文档问答系统，支持上传文档并通过 AI 进行智能问答。

## 架构

```
┌─────────────┐     ┌─────────────────┐     ┌─────────────┐
│   前端页面   │────▶│   RAG API       │────▶│  向量存储    │
│  /rag/page  │     │  /api/rag/*     │     │ (内存存储)   │
└─────────────┘     └─────────────────┘     └─────────────┘
                           │
                           ▼
                    ┌─────────────┐
                    │  阿里云百炼  │
                    │  嵌入+生成   │
                    └─────────────┘
```

## API 端点

### 1. 上传文档
```http
POST /api/rag/upload
Content-Type: multipart/form-data

file: <File>
sessionId: <sessionId>
```

支持格式：PDF、Word (doc/docx)、TXT、Markdown

### 2. 知识库问答
```http
POST /api/rag/chat
Content-Type: application/json

{
  "messages": [
    { "role": "user", "content": "产品的功能是什么？" }
  ],
  "sessionId": "<sessionId>"
}
```

返回：流式 SSE 响应

### 3. 获取文档列表
```http
GET /api/rag/documents?sessionId=<sessionId>
```

### 4. 删除文档
```http
DELETE /api/rag/documents?sessionId=<sessionId>&id=<docId>
```

### 5. 会话管理

#### 获取所有会话
```http
GET /api/rag/sessions
```

#### 创建会话（
```http
POST /api/rag/sessions
Content-Type: application/json

{
  "name": "我的知识库",
}
```

#### 更新会话
```http
PATCH /api/rag/sessions?id=<sessionId>
Content-Type: application/json

{
  "name": "新名称"
}
```

#### 删除会话
```http
DELETE /api/rag/sessions?id=<sessionId>
```

## 核心模块

### 向量存储 (`app/lib/vector-store.ts`)
- 内存中的向量数据库
- 支持余弦相似度检索
- 文本分块处理

### 文档解析 (`app/lib/document-parser.ts`)
- PDF 文本提取
- Word 文档解析
- 纯文本读取

### 嵌入生成 (`app/lib/embeddings.ts`)
- 调用阿里云百炼 text-embedding-v2 模型
- 支持本地 fallback（简单词袋模型）

### RAG 聊天 API (`app/api/rag/chat/route.ts`)
1. 接收用户查询
2. 生成查询向量
3. 检索相似文档
4. 构建增强提示词
5. 流式生成回答

## 预置文档

系统支持预置文档功能。将文档放入 `app/rag/` 目录，创建新会话时会自动加载。

当前预置文档：
- `yong.pdf` - 位于 `app/rag/yong.pdf`

配置预置文档：编辑 `app/lib/preset-documents.ts` 中的 `PRESET_DOCUMENTS` 数组。

## 使用流程

1. **进入 RAG 页面**: 点击首页导航栏的"知识库"按钮
2. **创建/选择会话**: 每个会话有独立的文档集合
3. **上传文档** (可选): 预置文档会自动加载，也可在"文档管理"标签页上传更多文件
4. **开始问答**: 切换到"知识问答"标签页提问
5. **查看结果**: AI 基于文档内容回答

## 待优化项

### 1. 向量存储持久化
当前使用内存存储，重启后数据丢失。可替换为：
- **Qdrant**: `https://qdrant.tech/` - 开源向量数据库
- **Pinecone**: `https://www.pinecone.io/` - 托管向量数据库
- **pgvector**: PostgreSQL 扩展

替换方法：
```typescript
// 修改 app/lib/vector-store.ts
// 将 Map 存储替换为 Qdrant 客户端调用
```

### 2. 嵌入模型
当前使用阿里云百炼的 text-embedding-v2，也可替换为：
- OpenAI text-embedding-3-small
- 本地嵌入模型 (如 BGE、M3E)

### 3. 文档解析
LlamaCloud 解析文档

### 4. 文本分块策略
当前使用简单的句子分块，可优化为：
- 语义分块
- 递归字符分块
- 固定大小滑动窗口

## 环境变量

确保 `.env.local` 包含：
```
ALIBABA_API_KEY=your-api-key
ALIBABA_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
```
