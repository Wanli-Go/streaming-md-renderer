import React, { createContext, memo, useContext, useId, useMemo, useRef } from 'react';
import ReactMarkdown, { type Components, type Options } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import type { Element, ElementContent } from 'hast';
import 'katex/dist/katex.min.css';
import { splitBlocks, isOpenFence } from '../core/blocks';
import { normalizeMarkdown } from '../core/normalize';
import { repairTail } from '../core/repair';
import rehypeStreaming from './rehypeStreaming';
import remarkTilde from './remarkTilde';
import CodeBlock from './CodeBlock';

export interface StreamingMarkdownProps {
  /** The full markdown received so far (not a delta). */
  text: string;
  /** True while more text is still arriving. Enables tail repair, fade-in and caret. */
  streaming?: boolean;
  /** Fade in newly arrived words. Set false for reduced motion. Default true. */
  animate?: boolean;
  /** Show the streaming caret at the end of the text. Default: same as `streaming`. */
  caret?: boolean;
  /** UI language for code block buttons. */
  locale?: 'en' | 'zh';
  className?: string;
  /** Called after a code block's copy button copied its contents. */
  onCopyCode?: (code: string) => void;
}

interface RenderConfig {
  locale: 'en' | 'zh';
  onCopyCode: React.RefObject<((code: string) => void) | undefined>;
}

const ConfigContext = createContext<RenderConfig>({ locale: 'en', onCopyCode: { current: undefined } });
const BlockContext = createContext<{ openFence: boolean; animate: boolean; caret: boolean }>({ openFence: false, animate: false, caret: false });

const textOf = (node: ElementContent): string =>
  node.type === 'text' ? node.value : node.type === 'element' ? node.children.map(textOf).join('') : '';

const Pre: Components['pre'] = ({ node }) => {
  const { locale, onCopyCode } = useContext(ConfigContext);
  const { openFence, animate, caret } = useContext(BlockContext);
  const codeEl = node?.children.find((c): c is Element => c.type === 'element' && c.tagName === 'code');
  const classes = (codeEl?.properties?.className as string[] | undefined) ?? [];
  const language = classes.find((c) => String(c).startsWith('language-'))?.slice('language-'.length);
  const code = codeEl ? textOf(codeEl).replace(/\n$/, '') : '';
  return (
    <CodeBlock
      code={code}
      language={language}
      streaming={openFence}
      animate={animate}
      caret={caret}
      locale={locale}
      onCopy={(c) => onCopyCode.current?.(c)}
    />
  );
};

const COMPONENTS: Components = {
  pre: Pre,
  // In-page anchors (footnotes) stay in the page; other links open a new tab.
  a: ({ node: _node, ...props }) =>
    props.href?.startsWith('#') ? <a {...props} /> : <a {...props} target="_blank" rel="noopener noreferrer" />,
  table: ({ node: _node, ...props }) => (
    <div className="smd-table-wrap">
      <table {...props} />
    </div>
  ),
};

const REMARK_PLUGINS: Options['remarkPlugins'] = [remarkGfm, remarkTilde, [remarkMath, { singleDollarTextMath: true }]];
const KATEX: NonNullable<Options['rehypePlugins']>[number] = [
  rehypeKatex,
  { throwOnError: false, strict: 'ignore', errorColor: 'var(--smd-error, #f87171)' },
];
const STATIC_REHYPE: Options['rehypePlugins'] = [KATEX];

interface BlockProps {
  markdown: string;
  tail: boolean;
  openFence: boolean;
  animate: boolean;
  caret: boolean;
  idPrefix: string;
}

const MarkdownBlock = memo(function MarkdownBlock({ markdown, tail, openFence, animate, caret, idPrefix }: BlockProps) {
  const rehypePlugins = useMemo<Options['rehypePlugins']>(
    () => (tail ? [KATEX, [rehypeStreaming, { fade: animate, caret: caret && !openFence }]] : STATIC_REHYPE),
    [tail, animate, caret, openFence],
  );
  const ctx = useMemo(() => ({ openFence, animate, caret }), [openFence, animate, caret]);
  if (!markdown.trim()) return null;
  return (
    <BlockContext.Provider value={ctx}>
      <ReactMarkdown
        remarkPlugins={REMARK_PLUGINS}
        rehypePlugins={rehypePlugins}
        remarkRehypeOptions={{ clobberPrefix: idPrefix }}
        components={COMPONENTS}
      >
        {markdown}
      </ReactMarkdown>
    </BlockContext.Provider>
  );
});

/**
 * Render (streaming) markdown.
 *
 * Pass the *accumulated* text on every update. Parsing is done on the whole
 * text with a CommonMark/GFM parser, so the result never depends on how the
 * provider happened to chunk its stream; completed blocks are memoised and
 * only the trailing block re-renders.
 */
export const StreamingMarkdown: React.FC<StreamingMarkdownProps> = ({
  text,
  streaming = false,
  animate = true,
  caret,
  locale = 'en',
  className,
  onCopyCode,
}) => {
  const onCopyRef = useRef(onCopyCode);
  onCopyRef.current = onCopyCode;
  const config = useMemo(() => ({ locale, onCopyCode: onCopyRef }), [locale]);
  const blocks = useMemo(() => splitBlocks(normalizeMarkdown(text)), [text]);
  const showCaret = caret ?? streaming;
  // Footnote ids must stay unique when several documents share a page.
  const idPrefix = `smd${useId().replace(/\W/g, '')}-`;

  return (
    <ConfigContext.Provider value={config}>
      <div className={className ? `smd-root ${className}` : 'smd-root'} data-streaming={streaming || undefined}>
        {blocks.map((block, i) => {
          const isTail = streaming && i === blocks.length - 1;
          return (
            <MarkdownBlock
              key={i}
              markdown={isTail ? repairTail(block) : block}
              tail={isTail}
              openFence={isTail && isOpenFence(block)}
              animate={isTail && animate}
              caret={isTail && showCaret}
              idPrefix={idPrefix}
            />
          );
        })}
        {streaming && showCaret && blocks.length === 0 && <i className="smd-caret" aria-hidden="true" />}
      </div>
    </ConfigContext.Provider>
  );
};

/** Static markdown (chat history, notes). Same renderer, no streaming behaviour. */
export const Markdown: React.FC<Omit<StreamingMarkdownProps, 'streaming' | 'caret' | 'animate'>> = (props) => (
  <StreamingMarkdown {...props} streaming={false} animate={false} />
);

export default StreamingMarkdown;
