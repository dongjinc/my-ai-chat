'use client';

import { useState, useEffect, useRef } from 'react';

interface TypeWriterProps {
  text: string;
  speed?: number;
  delay?: number;
  onComplete?: () => void;
  className?: string;
  cursor?: boolean;
  natural?: boolean; // 模拟人类打字，速度有随机变化
}

export function TypeWriter({
  text,
  speed = 50,
  delay = 0,
  onComplete,
  className = '',
  cursor = true,
  natural = true,
}: TypeWriterProps) {
  const [displayText, setDisplayText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showCursor, setShowCursor] = useState(true);
  const indexRef = useRef(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // 重置状态
    setDisplayText('');
    indexRef.current = 0;
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    const startTyping = () => {
      setIsTyping(true);
      
      const typeNextChar = () => {
        if (indexRef.current < text.length) {
          const nextChar = text.slice(0, indexRef.current + 1);
          setDisplayText(nextChar);
          indexRef.current++;
          
          // 自然打字效果：速度随机变化
          let nextDelay = speed;
          if (natural) {
            // 标点符号停顿稍长
            const char = text[indexRef.current - 1];
            if (['，', '。', '！', '？', ',', '.', '!', '?', '、', ';', '：', ':'].includes(char)) {
              nextDelay = speed * 3;
            } else if ([' ', '\n'].includes(char)) {
              nextDelay = speed * 1.5;
            } else {
              // 随机波动
              nextDelay = speed * (0.7 + Math.random() * 0.6);
            }
          }
          
          timeoutRef.current = setTimeout(typeNextChar, nextDelay);
        } else {
          setIsTyping(false);
          onComplete?.();
        }
      };

      timeoutRef.current = setTimeout(typeNextChar, delay);
    };

    startTyping();

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [text, speed, delay, onComplete, natural]);

  // 光标闪烁效果
  useEffect(() => {
    if (!cursor) return;
    const interval = setInterval(() => {
      setShowCursor((prev) => !prev);
    }, 530);
    return () => clearInterval(interval);
  }, [cursor]);

  return (
    <span className={className}>
      {displayText}
      {cursor && (
        <span
          className={`inline-block w-0.5 h-[1em] bg-current ml-0.5 align-middle transition-opacity duration-100 ${
            showCursor || isTyping ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </span>
  );
}

// 获取行内容的样式类名（根据内容动态判断）
function getLineClassName(line: string): string {
  if (line.startsWith('  •') || line.startsWith('  •')) {
    return 'pl-4 text-gray-400';
  }
  if (line === '') {
    return 'h-2'; // 空行高度
  }
  return 'font-medium';
}

// 多行打字机组件 - 真正的流式输出，字符逐个追加显示
// 关键：预渲染所有行占位，确保高度稳定，避免重排
interface MultiLineTypeWriterProps {
  lines: string[];
  speed?: number;
  lineDelay?: number;
  onComplete?: () => void;
  className?: string;
  lineClassName?: string;
  showAll?: boolean; // 如果为 true，立即显示全部内容（用于已完成状态）
}

export function MultiLineTypeWriter({
  lines,
  speed = 40,
  lineDelay = 200,
  onComplete,
  className = '',
  lineClassName = '',
  showAll = false,
}: MultiLineTypeWriterProps) {
  const [displayLines, setDisplayLines] = useState<string[]>(() => 
    showAll ? lines : new Array(lines.length).fill('')
  );
  const [lineIndex, setLineIndex] = useState(showAll ? lines.length : 0);
  const [charIndex, setCharIndex] = useState(showAll ? 0 : 0);
  const [isComplete, setIsComplete] = useState(showAll);
  const linesRef = useRef(lines);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 当 lines 或 showAll 变化时重置
  useEffect(() => {
    linesRef.current = lines;
    if (showAll) {
      setDisplayLines(lines);
      setLineIndex(lines.length);
      setIsComplete(true);
    } else {
      setDisplayLines(new Array(lines.length).fill(''));
      setLineIndex(0);
      setCharIndex(0);
      setIsComplete(false);
    }
  }, [lines, showAll]);

  // 打字逻辑
  useEffect(() => {
    if (showAll || isComplete) return;
    if (lineIndex >= linesRef.current.length) {
      setIsComplete(true);
      onComplete?.();
      return;
    }

    const currentLine = linesRef.current[lineIndex];
    
    if (charIndex > currentLine.length) {
      // 当前行已完成，进入下一行
      if (lineIndex < linesRef.current.length - 1) {
        setLineIndex(prev => prev + 1);
        setCharIndex(0);
      } else {
        setIsComplete(true);
        onComplete?.();
      }
      return;
    }

    // 计算下一次打字的延迟
    let nextDelay = speed;
    if (charIndex > 0 && charIndex <= currentLine.length) {
      const char = currentLine[charIndex - 1];
      if (['，', '。', '！', '？', ',', '.', '!', '?', '、', ';', '：', ':'].includes(char)) {
        nextDelay = speed * 3;
      } else if ([' '].includes(char)) {
        nextDelay = speed * 1.5;
      } else {
        nextDelay = speed * (0.7 + Math.random() * 0.6);
      }
    } else if (charIndex === 0 && lineIndex > 0) {
      // 换行延迟
      nextDelay = lineDelay;
    }

    timeoutRef.current = setTimeout(() => {
      if (charIndex <= currentLine.length) {
        setDisplayLines(prev => {
          const newLines = [...prev];
          newLines[lineIndex] = currentLine.slice(0, charIndex);
          return newLines;
        });
        setCharIndex(prev => prev + 1);
      }
    }, nextDelay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [lineIndex, charIndex, isComplete, speed, lineDelay, onComplete, showAll]);

  return (
    <div className={`space-y-1 ${className}`}>
      {lines.map((originalLine, index) => {
        const displayLine = displayLines[index];
        const dynamicClassName = getLineClassName(originalLine);
        const isCurrentLine = index === lineIndex && !isComplete;
        
        return (
          <div 
            key={index} 
            className={`${lineClassName} ${dynamicClassName}`}
            style={{ minHeight: originalLine === '' ? '0.5rem' : undefined }}
          >
            {/* 使用原始行计算高度，确保占位稳定 */}
            <span className="invisible absolute" aria-hidden="true">
              {originalLine || '\u00A0'}
            </span>
            {/* 实际显示的内容 */}
            <span className="relative">
              {displayLine || '\u00A0'}
              {isCurrentLine && (
                <span className="inline-block w-0.5 h-[1em] bg-current ml-0.5 align-middle animate-pulse" />
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
