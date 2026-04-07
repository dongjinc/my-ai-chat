"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CopilotSidebar } from "@copilotkit/react-ui";
import { useCopilotReadable, useCopilotAction, CopilotKit } from "@copilotkit/react-core";

// 示例任务类型
interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority: "high" | "medium" | "low";
}

// 示例文档类型
interface Document {
  id: string;
  title: string;
  content: string;
  lastModified: string;
}

export default function CopilotDemoPage() {
  // 状态管理
  const [tasks, setTasks] = useState<Task[]>([
    { id: "1", title: "完成 CopilotKit 集成", completed: false, priority: "high" },
    { id: "2", title: "测试百炼模型", completed: false, priority: "high" },
    { id: "3", title: "编写文档", completed: true, priority: "medium" },
  ]);

  const [documents, setDocuments] = useState<Document[]>([
    {
      id: "1",
      title: "项目介绍",
      content: "这是一个基于 Next.js 和 CopilotKit 的智能助手演示项目。",
      lastModified: "",
    },
    {
      id: "2",
      title: "技术栈",
      content: "使用 React, TypeScript, TailwindCSS, CopilotKit 和百炼模型。",
      lastModified: "",
    },
  ]);

  const [selectedDoc, setSelectedDoc] = useState<Document>(documents[0]);
  const [mounted, setMounted] = useState(false);

  // 只在客户端更新日期
  useEffect(() => {
    setMounted(true);
    const now = new Date().toLocaleString("zh-CN");
    setDocuments(prev => prev.map(doc => ({ ...doc, lastModified: now })));
    setSelectedDoc(prev => ({ ...prev, lastModified: now }));
  }, []);

  // 让 Copilot 了解当前任务列表
  useCopilotReadable({
    description: "当前用户的任务列表",
    value: tasks,
  });

  // 让 Copilot 了解当前文档
  useCopilotReadable({
    description: "当前选中的文档内容",
    value: selectedDoc,
  });

  // 生成唯一 ID
  const generateId = () => {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  // 定义添加任务的操作
  useCopilotAction({
    name: "addTask",
    description: "添加新任务到任务列表",
    parameters: [
      { name: "title", description: "任务标题", type: "string", required: true },
      { name: "priority", description: "优先级 high/medium/low", type: "string", required: false },
    ],
    handler: async ({ title, priority }: any) => {
      console.log("[addTask] called with:", { title, priority });
      const newTask: Task = {
        id: generateId(),
        title,
        completed: false,
        priority: priority || "medium",
      };
      setTasks((prev) => [...prev, newTask]);
      return `任务 "${title}" 已添加！`;
    },
  });

  // 定义完成任务的操作
  useCopilotAction({
    name: "completeTask",
    description: "将任务标记为已完成。请提供任务标题关键词",
    parameters: [
      { name: "keyword", description: "任务标题关键词", type: "string", required: true },
    ],
    handler: async ({ keyword }: any) => {
      console.log("[completeTask] called with:", { keyword });
      const targetTask = tasks.find((t) => 
        t.title.toLowerCase().includes(keyword.toLowerCase())
      );
      
      if (!targetTask) {
        return `未找到包含 "${keyword}" 的任务。当前任务：${tasks.map((t) => t.title).join(", ")}`;
      }
      
      setTasks((prev) =>
        prev.map((t) => (t.id === targetTask.id ? { ...t, completed: true } : t))
      );
      return `任务 "${targetTask.title}" 已完成！`;
    },
  });

  // 定义删除任务的操作
  useCopilotAction({
    name: "deleteTask",
    description: "删除任务。请提供任务标题关键词",
    parameters: [
      { name: "keyword", description: "任务标题关键词", type: "string", required: true },
    ],
    handler: async ({ keyword }: any) => {
      console.log("[deleteTask] called with:", { keyword });
      const targetTask = tasks.find((t) => 
        t.title.toLowerCase().includes(keyword.toLowerCase())
      );
      
      if (!targetTask) {
        return `未找到包含 "${keyword}" 的任务。当前任务：${tasks.map((t) => t.title).join(", ")}`;
      }
      
      setTasks((prev) => prev.filter((t) => t.id !== targetTask.id));
      return `任务 "${targetTask.title}" 已删除！`;
    },
  });

  // 定义创建文档的操作
  useCopilotAction({
    name: "createDocument",
    description: "创建新文档",
    parameters: [
      { name: "title", description: "文档标题", type: "string", required: true },
      { name: "content", description: "文档内容", type: "string", required: true },
    ],
    handler: async ({ title, content }: any) => {
      console.log("[createDocument] called with:", { title, content });
      const newDoc: Document = {
        id: generateId(),
        title,
        content,
        lastModified: mounted ? new Date().toLocaleString("zh-CN") : "",
      };
      setDocuments((prev) => [...prev, newDoc]);
      return `文档 "${title}" 已创建！`;
    },
  });

  // 本地添加任务函数
  const addTask = () => {
    const title = prompt("请输入任务标题:");
    if (title) {
      const newTask: Task = {
        id: generateId(),
        title,
        completed: false,
        priority: "medium",
      };
      setTasks((prev) => [...prev, newTask]);
    }
  };

  // 本地切换任务状态
  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  // 本地删除任务
  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <CopilotKit runtimeUrl="/api/copilotkit">
      <CopilotSidebar
        instructions={`你是一个智能助手，可以帮助用户管理任务和文档。

  当前任务列表:
  ${tasks.map((t, i) => `${i + 1}. ${t.title} ${t.completed ? '✓' : '○'}`).join('\n')}

  可用操作:
  1. addTask(title, priority): 添加新任务
  2. completeTask(keyword): 完成任务，keyword是任务标题关键词，例如"CopilotKit"
  3. deleteTask(keyword): 删除任务，keyword是任务标题关键词  
  4. createDocument(title, content): 创建文档

  请用中文回复。当用户说"完成 CopilotKit 任务"时，调用 completeTask 并传入 keyword="CopilotKit"。`}
        labels={{
          title: "AI 智能助手",
          initial: "你好！我可以帮你管理任务。\n\n试试说：\n• 添加一个任务：学习 React\n• 完成 CopilotKit 任务\n• 删除测试任务",
          placeholder: "输入消息...",
        }}
        defaultOpen={true}
      >
        <div className="min-h-screen bg-gray-50">
          {/* 导航栏 */}
          <nav className="bg-white border-b border-gray-200 px-4 py-3">
            <div className="max-w-6xl mx-auto flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link
                  href="/"
                  className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  返回首页
                </Link>
                <div className="w-px h-6 bg-gray-300" />
                <h1 className="text-xl font-bold text-gray-900">
                  🤖 CopilotKit + 百炼模型演示
                </h1>
              </div>
              <div className="text-sm text-gray-500">
                按 <kbd className="px-2 py-1 bg-gray-100 rounded">Ctrl</kbd> +{" "}
                <kbd className="px-2 py-1 bg-gray-100 rounded">/</kbd> 打开助手
              </div>
            </div>
          </nav>

          {/* 主内容区 */}
          <main className="max-w-6xl mx-auto p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 任务管理区 */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                      <span>📋</span>
                      任务管理
                    </h2>
                    <button
                      onClick={addTask}
                      className="px-3 py-1.5 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-1"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      添加任务
                    </button>
                  </div>
                </div>
                <div className="p-4">
                  {tasks.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <p>暂无任务</p>
                      <p className="text-sm mt-1">点击上方按钮或让 AI 帮你添加</p>
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {tasks.map((task) => (
                        <li
                          key={task.id}
                          className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                            task.completed
                              ? "bg-gray-50 border-gray-100"
                              : "bg-white border-gray-200 hover:border-blue-300"
                          }`}
                        >
                          <button
                            onClick={() => toggleTask(task.id)}
                            className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                              task.completed
                                ? "bg-green-500 border-green-500"
                                : "border-gray-300 hover:border-blue-400"
                            }`}
                          >
                            {task.completed && (
                              <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            )}
                          </button>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm font-medium ${task.completed ? "text-gray-400 line-through" : "text-gray-900"}`}>
                              {task.title}
                            </p>
                          </div>
                          <span className={`flex-shrink-0 px-2 py-0.5 text-xs rounded-full ${
                            task.priority === "high"
                              ? "bg-red-100 text-red-700"
                              : task.priority === "medium"
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-green-100 text-green-700"
                          }`}>
                            {task.priority === "high" ? "高" : task.priority === "medium" ? "中" : "低"}
                          </span>
                          <button
                            onClick={() => deleteTask(task.id)}
                            className="flex-shrink-0 p-1 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* 文档编辑区 */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                      <span>📝</span>
                      文档编辑
                    </h2>
                    <select
                      value={selectedDoc.id}
                      onChange={(e) => {
                        const doc = documents.find((d) => d.id === e.target.value);
                        if (doc) setSelectedDoc(doc);
                      }}
                      className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {documents.map((doc) => (
                        <option key={doc.id} value={doc.id}>
                          {doc.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="p-4">
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">文档标题</label>
                    <input
                      type="text"
                      value={selectedDoc.title}
                      readOnly
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">内容</label>
                    <textarea
                      value={selectedDoc.content}
                      onChange={(e) => {
                        const newContent = e.target.value;
                        const now = mounted ? new Date().toLocaleString("zh-CN") : "";
                        setDocuments((prev) =>
                          prev.map((d) =>
                            d.id === selectedDoc.id ? { ...d, content: newContent, lastModified: now } : d
                          )
                        );
                        setSelectedDoc((prev) => ({ ...prev, content: newContent, lastModified: now }));
                      }}
                      rows={10}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      placeholder="输入文档内容..."
                    />
                  </div>
                  <p className="mt-2 text-xs text-gray-400">
                    最后修改: {selectedDoc.lastModified || "未修改"}
                  </p>
                </div>
              </div>
            </div>

            {/* 使用说明 */}
            <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-blue-900 mb-3">💡 使用说明</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-800">
                <div>
                  <h4 className="font-medium mb-2">你可以对 AI 说:</h4>
                  <ul className="space-y-1 list-disc list-inside">
                    <li>"添加任务：学习 React"</li>
                    <li>"完成 CopilotKit 任务"</li>
                    <li>"删除测试任务"</li>
                    <li>"创建文档，标题是会议纪要"</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium mb-2">AI 能力:</h4>
                  <ul className="space-y-1 list-disc list-inside">
                    <li>实时查看任务列表和文档内容</li>
                    <li>通过自然语言管理任务</li>
                    <li>创建和编辑文档</li>
                  </ul>
                </div>
              </div>
            </div>
          </main>
        </div>
      </CopilotSidebar>
    </CopilotKit>
  );
}
