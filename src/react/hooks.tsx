import React, { useCallback, useRef, useState } from 'react';
import { StreamingMarkdown } from './StreamingMarkdown';

export interface UseStreamingMarkdownOptions {
  reduceMotion?: boolean;
  language?: 'en' | 'zh';
  /** 'streaming' enables fade-in + caret. 'static' renders finished content. */
  mode?: 'streaming' | 'static';
}

export interface UseStreamingMarkdownReturn {
  rendered: React.ReactNode[];
  appendChunk: (chunk: string) => void;
  reset: () => void;
  getRawContent: () => string;
  isEmpty: boolean;
}

/**
 * Chunk-in, React-out hook (0.2-compatible API). Prefer passing accumulated
 * text to <StreamingMarkdown> directly when you already keep it in state.
 */
export function useStreamingMarkdown(options: UseStreamingMarkdownOptions = {}): UseStreamingMarkdownReturn {
  const { reduceMotion = false, language = 'en', mode = 'streaming' } = options;
  const buffer = useRef('');
  const [text, setText] = useState('');

  const appendChunk = useCallback((chunk: string) => {
    if (!chunk) return;
    buffer.current += chunk;
    setText(buffer.current);
  }, []);

  const reset = useCallback(() => {
    buffer.current = '';
    setText('');
  }, []);

  const getRawContent = useCallback(() => buffer.current, []);

  return {
    rendered: [
      <StreamingMarkdown
        key="smd"
        text={text}
        streaming={mode === 'streaming'}
        animate={!reduceMotion}
        locale={language}
      />,
    ],
    appendChunk,
    reset,
    getRawContent,
    isEmpty: text.length === 0,
  };
}

export interface UseStaticMarkdownOptions {
  reduceMotion?: boolean;
  language?: 'en' | 'zh';
}

export interface UseStaticMarkdownReturn {
  rendered: React.ReactNode[];
  isEmpty: boolean;
}

/** Render finished markdown (0.2-compatible API). */
export function useStaticMarkdown(content: string, options: UseStaticMarkdownOptions = {}): UseStaticMarkdownReturn {
  return {
    rendered: [<StreamingMarkdown key="smd" text={content} locale={options.language ?? 'en'} />],
    isEmpty: !content.trim(),
  };
}
