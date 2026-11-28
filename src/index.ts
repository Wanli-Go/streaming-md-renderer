import './react/styles.css';

// React renderer (recommended)
export { StreamingMarkdown, Markdown } from './react/StreamingMarkdown';
export type { StreamingMarkdownProps } from './react/StreamingMarkdown';
export { MarkdownSource } from './react/MarkdownSource';
export type { MarkdownSourceProps } from './react/MarkdownSource';
export { CodeBlock } from './react/CodeBlock';
export type { CodeBlockProps } from './react/CodeBlock';
export { MathBlock } from './legacy/react/components/MathBlock';
export type { MathBlockProps } from './legacy/react/components/MathBlock';
export { useStreamingMarkdown, useStaticMarkdown } from './react/hooks';
export type {
  UseStreamingMarkdownOptions,
  UseStreamingMarkdownReturn,
  UseStaticMarkdownOptions,
  UseStaticMarkdownReturn,
} from './react/hooks';

// Framework-agnostic helpers
export { splitBlocks, isOpenFence } from './core/blocks';
export { normalizeMarkdown, escapeCurrency, currencySigns } from './core/normalize';
export { repairTail } from './core/repair';
export { splitByCode, mapProse } from './core/scan';
export { segmentText } from './react/rehypeStreaming';
export { highlight, resolveLanguage } from './react/prism';
