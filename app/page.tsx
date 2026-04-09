'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { TypeWriter, MultiLineTypeWriter } from './components/TypeWriter';

// 简历内容配置
const resumeSections = {
  header: {
    name: '张三',
    title: '资深前端/AI应用开发工程师',
    subtitle: '8年经验 | React/Vue/Node.js',
  },
  sections: [
    {
      title: '💼 工作经历',
      items: [
        '【2021.06 - 至今】 字节跳动 - 高级前端工程师',
        '  • 负责抖音创作者平台前端架构设计与开发',
        '  • 主导微前端架构改造，提升团队开发效率 40%',
        '  • 优化首屏加载性能，FCP 从 2.5s 降至 0.8s',
        '',
        '【2019.07 - 2021.05】 阿里巴巴 - 前端工程师',
        '  • 参与淘宝商家后台系统开发',
        '  • 开发通用组件库，被 10+ 团队采用',
        '  • 推动前端工程化建设，搭建 CI/CD 流程',
      ],
    },
    {
      title: '🎓 教育背景',
      items: [
        '【2015.09 - 2019.06】 浙江大学 - 计算机科学与技术（本科）',
        '  • GPA: 3.8/4.0，专业排名前 10%',
        '  • 获得校级优秀毕业生称号',
      ],
    },
    {
      title: '🚀 项目经历',
      items: [
        '【低代码平台】',
        '  • 核心开发者，支持可视化搭建 H5/小程序页面',
        '  • 日均 UV 50万+，服务 200+ 业务方',
        '',
        '【实时监控大屏】',
        '  • 基于 WebGL 实现 3D 数据可视化',
        '  • 支持 10万+ 数据点实时渲染',
      ],
    },
    {
      title: '🛠️ 技术栈',
      items: [
        '前端: React / Vue / TypeScript / Next.js / TailwindCSS',
        '工程化: Webpack / Vite / Rollup / Monorepo',
        '后端: Node.js / Express / NestJS / PostgreSQL',
        '工具: Git / Docker / Kubernetes / CI/CD',
      ],
    },
    {
      title: '📞 联系方式',
      items: [
        '邮箱: zhangsan@example.com',
        'GitHub: github.com/zhangsan',
        '博客: zhangsan.dev',
      ],
    },
  ],
};

export default function MePage() {
  const [currentSection, setCurrentSection] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [showReplay, setShowReplay] = useState(false);

  const handleSectionComplete = useCallback(() => {
    if (currentSection < resumeSections.sections.length - 1) {
      setTimeout(() => {
        setCurrentSection((prev) => prev + 1);
      }, 400);
    } else {
      setTimeout(() => {
        setIsComplete(true);
        setShowReplay(true);
      }, 600);
    }
  }, [currentSection]);

  const handleReplay = () => {
    setCurrentSection(0);
    setIsComplete(false);
    setShowReplay(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-gray-900 text-gray-100">
      {/* 导航栏 */}
      <nav className="fixed top-0 left-0 right-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          {/* Logo - 左侧 */}
          <Link
            href="/"
            className="flex items-center gap-3 text-white font-bold text-xl transition-all hover:scale-105"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <svg
                className="w-6 h-6 text-white"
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
            </div>
            <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              D-Yong
            </span>
          </Link>

          {/* 导航 - 右侧 */}
          <div className="flex items-center gap-3">
            <Link
              href="/chat"
              className="group flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-gray-300 hover:text-white bg-gray-800/60 hover:bg-gradient-to-r hover:from-blue-600 hover:to-purple-600 rounded-xl border border-gray-700/50 hover:border-transparent transition-all duration-300"
            >
              <svg
                className="w-4 h-4 group-hover:scale-110 transition-transform"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
              Chat
            </Link>
            <Link
              href="/rag"
              className="group flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-gray-300 hover:text-white bg-gray-800/60 hover:bg-gradient-to-r hover:from-purple-600 hover:to-pink-600 rounded-xl border border-gray-700/50 hover:border-transparent transition-all duration-300"
            >
              <svg
                className="w-4 h-4 group-hover:scale-110 transition-transform"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                />
              </svg>
              RAG知识库
            </Link>
          </div>
        </div>
      </nav>

      {/* 主内容 */}
      <main className="pt-20 pb-20 px-4">
        <div className="max-w-3xl mx-auto">
          {/* 头部信息 */}
          <header className="mb-12 text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              {resumeSections.header.name}
            </h1>
            <p className="text-xl text-gray-300 mb-2">
              <TypeWriter
                text={resumeSections.header.title}
                speed={60}
                delay={500}
                cursor={false}
              />
            </p>
            <p className="text-gray-500">
              <TypeWriter
                text={resumeSections.header.subtitle}
                speed={40}
                delay={1200}
                cursor={false}
              />
            </p>
          </header>

          {/* 简历内容 - 预渲染所有section占位，避免重排 */}
          <div className="flex flex-col gap-8">
            {resumeSections.sections.map((section, index) => {
              const isVisible = index <= currentSection;
              const isCompleted = index < currentSection;
              
              return (
                <section
                  key={section.title}
                  className={`bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50 shadow-xl transition-opacity duration-500 ${
                    isVisible ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{
                    pointerEvents: isVisible ? 'auto' : 'none',
                  }}
                >
                  <h2 className="text-xl font-bold text-blue-400 mb-4 flex items-center gap-2">
                    {section.title}
                  </h2>
                  {isVisible && (
                    // 使用相同的组件渲染，只是已完成时传入 showAll=true
                    // 确保渲染结构完全一致，避免高度变化导致的重排
                    <MultiLineTypeWriter
                      lines={section.items}
                      speed={25}
                      lineDelay={200}
                      onComplete={handleSectionComplete}
                      lineClassName="text-gray-300 leading-relaxed"
                      showAll={isCompleted}
                    />
                  )}
                </section>
              );
            })}
          </div>

          {/* 完成提示 */}
          {isComplete && (
            <div className="mt-12 text-center animate-fade-in">
              <div className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full text-white font-medium shadow-lg shadow-blue-500/25">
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
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                简历加载完成
              </div>
            </div>
          )}

          {/* 重播按钮 */}
          {showReplay && (
            <div className="mt-8 text-center">
              <button
                onClick={handleReplay}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gray-800 hover:bg-gray-700 text-white rounded-xl transition-all duration-300 border border-gray-700 hover:border-gray-600"
              >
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
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                重新播放
              </button>
            </div>
          )}

          {/* 底部装饰 */}
          {/* <footer className="mt-20 text-center text-gray-600 text-sm">
            <p>© 2026 {resumeSections.header.name}. All rights reserved.</p>
            <p className="mt-1">Built with Next.js & TailwindCSS</p>
          </footer> */}
        </div>
      </main>

      {/* 全局样式 */}
      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fadeIn 0.5s ease-out;
        }
      `}</style>
    </div>
  );
}
