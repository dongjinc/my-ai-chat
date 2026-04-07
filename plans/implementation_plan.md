# 升级 Markdown 组件 — Gemini 风格代码块渲染

将当前基于正则的 [Markdown.tsx](file:///d:/Spacex/vlancode/my-ai-chat/app/components/Markdown.tsx) 重写为 `react-markdown` + 语法高亮方案，实现类似 Gemini 的高级代码块体验。

## 方案变更

### 依赖安装

安装：`react-markdown`、`remark-gfm`、`react-syntax-highlighter`、`@types/react-syntax-highlighter`

---

### 代码块组件

#### [新建] [CodeBlock.tsx](file:///d:/Spacex/vlancode/my-ai-chat/app/components/CodeBlock.tsx)

独立代码块组件，包含：
- **语言标签**（左上角，如 "python"、"javascript"）
- **一键复制按钮**（右上角，点击后显示 ✓ 图标并在 2 秒后复原）
- **语法高亮**，使用 `react-syntax-highlighter`，采用 One Dark 等现代主题
- **行号显示**（超过 3 行的代码块自动开启）
- **平滑悬停效果** + 圆角设计，匹配 Lucid 设计系统
- 深色背景与浅色聊天界面形成对比

---

### Markdown 渲染器

#### [修改] [Markdown.tsx](file:///d:/Spacex/vlancode/my-ai-chat/app/components/Markdown.tsx)

用 `react-markdown` + `remark-gfm` 替换全部正则渲染逻辑：
- **代码块** → 委托给新的 `CodeBlock` 组件
- **行内代码** → 带微妙背景色的 `<code>` 样式
- **表格** → 带边框、交替行颜色
- **标题、列表、引用块、链接** → 使用 Lucid 调色板精心设计
- **GFM 支持** → 删除线、任务列表、表格（通过 `remark-gfm`）

不再使用 `dangerouslySetInnerHTML`，改用 React 组件树，更加安全。

---

### 无需修改其他文件

[ThinkBlock.tsx](file:///d:/Spacex/vlancode/my-ai-chat/app/components/ThinkBlock.tsx) 和 [LucidChat.tsx](file:///d:/Spacex/vlancode/my-ai-chat/app/components/LucidChat.tsx) 已通过 `<Markdown content={...} />` 引用，接口保持不变（`content: string`），无需任何改动。

## 验证方案

### 手动验证
1. 运行 `pnpm dev` 启动开发服务器
2. 在浏览器打开 Lucid 聊天页面
3. 发送消息让 AI 返回多种语言的代码（如"用 Python、JavaScript、Rust 分别写一个 Hello World"）
4. 检查以下效果：
   - 代码块具有深色背景和语法高亮
   - 左上角显示语言标签
   - 右上角显示复制按钮，点击后复制代码并显示 ✓
   - 行内代码 `如此显示` 带有微妙背景
   - 表格、粗体、斜体、链接等正确渲染
   - ThinkBlock 内的内容也使用新的 Markdown 渲染
