'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { TypeWriter, MultiLineTypeWriter } from '../components/TypeWriter';

// 简历内容配置
const resumeSections = {
  header: {
    name: '张三',
    title: '高级前端工程师',
    subtitle: '5年经验 | React/Vue/Node.js',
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
      <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-900/80 backdrop-blur-md border-b border-gray-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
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
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            返回聊天
          </Link>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-400 hover:text-white transition-colors"
            >
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
              </svg>
            </a>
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

          {/* 简历内容 */}
          <div className="space-y-8">
            {resumeSections.sections.slice(0, currentSection + 1).map(
              (section, index) => (
                <section
                  key={section.title}
                  className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50 shadow-xl"
                  style={{
                    animation: 'fadeIn 0.5s ease-out',
                  }}
                >
                  <h2 className="text-xl font-bold text-blue-400 mb-4 flex items-center gap-2">
                    {section.title}
                  </h2>
                  {index < currentSection ? (
                    // 已完成的section直接显示全部内容
                    <div className="space-y-1 text-gray-300 leading-relaxed">
                      {section.items.map((item, i) => (
                        <div
                          key={i}
                          className={
                            item.startsWith('  •') || item.startsWith('  •')
                              ? 'pl-4 text-gray-400'
                              : item === ''
                              ? 'h-2'
                              : 'font-medium'
                          }
                        >
                          {item || '\u00A0'}
                        </div>
                      ))}
                    </div>
                  ) : (
                    // 当前section使用打字机效果
                    <MultiLineTypeWriter
                      lines={section.items}
                      speed={25}
                      lineDelay={200}
                      onComplete={handleSectionComplete}
                      lineClassName="text-gray-300 leading-relaxed"
                    />
                  )}
                </section>
              )
            )}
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
          <footer className="mt-20 text-center text-gray-600 text-sm">
            <p>© 2026 {resumeSections.header.name}. All rights reserved.</p>
            <p className="mt-1">Built with Next.js & TailwindCSS</p>
          </footer>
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
