'use client';

import React, { useState, useCallback } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface CodeBlockProps {
  language?: string;
  children: string;
  inline?: boolean;
}

// 语言显示名称映射
const languageDisplayNames: Record<string, string> = {
  js: 'JavaScript',
  jsx: 'JSX',
  ts: 'TypeScript',
  tsx: 'TSX',
  py: 'Python',
  python: 'Python',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  less: 'LESS',
  json: 'JSON',
  yaml: 'YAML',
  yml: 'YAML',
  xml: 'XML',
  sql: 'SQL',
  bash: 'Bash',
  shell: 'Shell',
  sh: 'Shell',
  zsh: 'Zsh',
  powershell: 'PowerShell',
  ps1: 'PowerShell',
  java: 'Java',
  kotlin: 'Kotlin',
  swift: 'Swift',
  go: 'Go',
  rust: 'Rust',
  c: 'C',
  cpp: 'C++',
  'c++': 'C++',
  csharp: 'C#',
  'c#': 'C#',
  php: 'PHP',
  ruby: 'Ruby',
  r: 'R',
  dart: 'Dart',
  lua: 'Lua',
  perl: 'Perl',
  scala: 'Scala',
  haskell: 'Haskell',
  elixir: 'Elixir',
  clojure: 'Clojure',
  graphql: 'GraphQL',
  dockerfile: 'Dockerfile',
  docker: 'Docker',
  markdown: 'Markdown',
  md: 'Markdown',
  toml: 'TOML',
  ini: 'INI',
  diff: 'Diff',
  plaintext: 'Text',
  text: 'Text',
  txt: 'Text',
};

// 自定义 oneDark 主题微调
const customStyle: Record<string, React.CSSProperties> = {
  ...oneDark,
  'pre[class*="language-"]': {
    ...(oneDark['pre[class*="language-"]'] as React.CSSProperties),
    margin: 0,
    padding: '16px',
    borderRadius: 0,
    fontSize: '13px',
    lineHeight: '1.6',
    background: '#1e1e2e',
  },
  'code[class*="language-"]': {
    ...(oneDark['code[class*="language-"]'] as React.CSSProperties),
    fontSize: '13px',
    lineHeight: '1.6',
    background: 'transparent',
  },
};

export default function CodeBlock({ language, children, inline }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const codeText = typeof children === 'string' ? children : String(children);
  const trimmedCode = codeText.replace(/\n$/, '');
  const lang = language?.toLowerCase() || '';
  const displayName = languageDisplayNames[lang] || (lang ? lang.charAt(0).toUpperCase() + lang.slice(1) : 'Code');
  const lineCount = trimmedCode.split('\n').length;

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(trimmedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const textarea = document.createElement('textarea');
      textarea.value = trimmedCode;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [trimmedCode]);

  // 行内代码 - Tailwind 版本
  if (inline) {
    return (
      <code className="bg-[#4a40e0]/10 text-[#6b5ce7] px-1.5 py-0.5 rounded-md text-sm font-medium break-words font-mono">
        {children}
      </code>
    );
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap');
        .code-block-body::-webkit-scrollbar {
          height: 6px;
        }
        .code-block-body::-webkit-scrollbar-track {
          background: transparent;
        }
        .code-block-body::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,0.1);
          border-radius: 10px;
        }
        .code-block-body::-webkit-scrollbar-thumb:hover {
          background: rgba(255,255,255,0.2);
        }
      `}</style>

      <div className="rounded-xl overflow-hidden my-3 border border-white/[0.06] shadow-[0_4px_24px_rgba(0,0,0,0.12),0_1px_4px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_32px_rgba(0,0,0,0.18),0_2px_8px_rgba(0,0,0,0.1)] transition-shadow duration-200">
        {/* 顶部栏：语言标签 + 复制按钮 */}
        <div className="flex items-center justify-between px-4 py-2 bg-[#181825] border-b border-white/[0.06]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white/60 uppercase tracking-wide font-sans">
            <span className="w-2 h-2 rounded-full bg-gradient-to-br from-[#6b5ce7] to-[#9795ff] shrink-0" />
            {displayName}
          </div>
          <button
            className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition-all duration-200 ${
              copied
                ? 'bg-emerald-400/15 text-emerald-400 border border-emerald-400/30'
                : 'bg-white/[0.06] text-white/50 border border-white/[0.08] hover:bg-white/[0.12] hover:text-white/85 hover:border-white/[0.15]'
            }`}
            onClick={handleCopy}
            aria-label="Copy code"
          >
            {copied ? (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                已复制
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                </svg>
                复制
              </>
            )}
          </button>
        </div>

        {/* 代码主体 */}
        <div className="bg-[#1e1e2e] overflow-x-auto code-block-body">
          <SyntaxHighlighter
            style={customStyle}
            language={lang || 'text'}
            showLineNumbers={lineCount > 3}
            lineNumberStyle={{
              minWidth: '2.5em',
              paddingRight: '16px',
              color: 'rgba(255,255,255,0.15)',
              fontSize: '12px',
              userSelect: 'none',
              textAlign: 'right',
            }}
            customStyle={{
              margin: 0,
              padding: '16px',
              background: '#1e1e2e',
              fontSize: '13px',
              lineHeight: '1.6',
              fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
            }}
            codeTagProps={{
              style: {
                fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
                fontSize: '13px',
              },
            }}
            wrapLongLines={false}
          >
            {trimmedCode}
          </SyntaxHighlighter>
        </div>
      </div>
    </>
  );
}
