'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CodeBlock from './CodeBlock';

interface MarkdownProps {
  content: string;
}

export function Markdown({ content }: MarkdownProps) {
  if (!content) return null;

  return (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // 代码块渲染
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const isInline = !match && !className;

            if (isInline) {
              // 行内代码
              return <CodeBlock inline>{String(children)}</CodeBlock>;
            }

            // 代码块
            return (
              <CodeBlock language={match?.[1]}>
                {String(children)}
              </CodeBlock>
            );
          },

          // 代码块 pre 标签处理
          pre({ children }) {
            return <>{children}</>;
          },

          // 段落
          p({ children, ...props }) {
            return (
              <p className="my-1 leading-relaxed" {...props}>
                {children}
              </p>
            );
          },

          // 标题
          h1({ children, ...props }) {
            return (
              <h1 className="text-2xl font-bold mt-4 mb-2" {...props}>
                {children}
              </h1>
            );
          },
          h2({ children, ...props }) {
            return (
              <h2 className="text-xl font-bold mt-4 mb-2" {...props}>
                {children}
              </h2>
            );
          },
          h3({ children, ...props }) {
            return (
              <h3 className="text-lg font-bold mt-3 mb-1" {...props}>
                {children}
              </h3>
            );
          },

          // 列表
          ul({ children, ...props }) {
            return (
              <ul className="my-2 ml-4 list-disc space-y-0.5" {...props}>
                {children}
              </ul>
            );
          },
          ol({ children, ...props }) {
            return (
              <ol className="my-2 ml-4 list-decimal space-y-0.5" {...props}>
                {children}
              </ol>
            );
          },
          li({ children, ...props }) {
            return (
              <li className="leading-relaxed" {...props}>
                {children}
              </li>
            );
          },

          // 引用块
          blockquote({ children, ...props }) {
            return (
              <blockquote
                className="border-l-4 border-gray-300 pl-4 py-1 my-2 text-gray-600 italic"
                {...props}
              >
                {children}
              </blockquote>
            );
          },

          // 链接
          a({ children, href, ...props }) {
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 hover:underline"
                {...props}
              >
                {children}
              </a>
            );
          },

          // 水平线
          hr({ ...props }) {
            return <hr className="my-3 border-gray-200" {...props} />;
          },

          // 表格 - GFM 支持
          table({ children, ...props }) {
            return (
              <div className="overflow-x-auto my-3">
                <table
                  className="min-w-full border border-gray-200 text-sm"
                  {...props}
                >
                  {children}
                </table>
              </div>
            );
          },
          thead({ children, ...props }) {
            return (
              <thead className="bg-gray-50" {...props}>
                {children}
              </thead>
            );
          },
          tbody({ children, ...props }) {
            return (
              <tbody className="divide-y divide-gray-200" {...props}>
                {children}
              </tbody>
            );
          },
          tr({ children, ...props }) {
            return (
              <tr className="even:bg-gray-50/50" {...props}>
                {children}
              </tr>
            );
          },
          th({ children, ...props }) {
            return (
              <th
                className="px-4 py-2 text-left font-semibold border-b border-gray-200"
                {...props}
              >
                {children}
              </th>
            );
          },
          td({ children, ...props }) {
            return (
              <td
                className="px-4 py-2 border-b border-gray-100"
                {...props}
              >
                {children}
              </td>
            );
          },

          // 删除线 - GFM 支持
          del({ children, ...props }) {
            return (
              <del className="text-gray-400" {...props}>
                {children}
              </del>
            );
          },

          // 加粗
          strong({ children, ...props }) {
            return (
              <strong className="font-semibold" {...props}>
                {children}
              </strong>
            );
          },

          // 斜体
          em({ children, ...props }) {
            return <em {...props}>{children}</em>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
