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

// 多行打字机组件 - 逐行显示，避免重复
interface MultiLineTypeWriterProps {
  lines: string[];
  speed?: number;
  lineDelay?: number;
  onComplete?: () => void;
  className?: string;
  lineClassName?: string;
}

export function MultiLineTypeWriter({
  lines,
  speed = 40,
  lineDelay = 200,
  onComplete,
  className = '',
  lineClassName = '',
}: MultiLineTypeWriterProps) {
  const [completedCount, setCompletedCount] = useState(0);
  const [isAllComplete, setIsAllComplete] = useState(false);

  // 当一行完成时的处理
  const handleLineComplete = () => {
    if (completedCount < lines.length - 1) {
      setTimeout(() => {
        setCompletedCount((prev) => prev + 1);
      }, lineDelay);
    } else {
      setIsAllComplete(true);
      onComplete?.();
    }
  };

  // 获取当前要显示的行（只显示已完成的和当前正在打的）
  const visibleLines = lines.slice(0, completedCount + 1);
  const currentLineIndex = completedCount;

  return (
    <div className={className}>
      {visibleLines.map((line, index) => (
        <div key={`${index}-${line.slice(0, 10)}`} className={lineClassName}>
          {index < currentLineIndex || isAllComplete ? (
            // 已完成的行直接显示完整内容
            line || '\u00A0'
          ) : (
            // 当前正在打的行使用打字机效果
            <TypeWriter
              text={line}
              speed={speed}
              onComplete={handleLineComplete}
              cursor={true}
              natural={true}
            />
          )}
        </div>
      ))}
    </div>
  );
}
