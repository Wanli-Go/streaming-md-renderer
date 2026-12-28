'use client';
import { memo, useId, useMemo, useRef, type ComponentType } from 'react';
import ReactMarkdown, { type Components, type UrlTransform } from 'react-markdown';
import type { PluggableList } from 'unified';
import { prepare } from '../core/index.ts';
import { CodeBlock, type CodeBlockProps } from './CodeBlock.tsx';
import { ConfigContext, ENGLISH, TailContext, useSame, type Highlight, type Labels, type MathProps } from './config.ts';
import { PARTS } from './parts.tsx';
import { SYNTAX, SYNTAX_WITH_MATH } from './syntax.ts';
import rehypeTail, { type TailOptions } from './tail.ts';

export interface MarkdownProps {
  /** The Markdown: all of it, and not only what is new. */
  text: string;
  /** Added to the element around it. The size of the text is that of its surroundings. */
  className?: string | undefined;
  /** Colours code. There is one in `streaming-md-renderer/prism`. */
  highlight?: Highlight | undefined;
  /** Draws formulas. There is one in `streaming-md-renderer/katex`. Unset: a `$` is a dollar. */
  math?: ComponentType<MathProps> | undefined;
  /** What the button of a code block says. */
  labels?: Labels | undefined;
  /** Code was copied by that button. */
  onCopyCode?: ((code: string) => void) | undefined;
  /** Takes the place of the code block. */
  codeBlock?: ComponentType<CodeBlockProps> | undefined;
  /** Components for other elements, by their names, as react-markdown has them: `{ a: MyLink, img: MyPicture }`. */
  components?: Components | undefined;
  /** What becomes of an address before it is used, as react-markdown has it. By default, unsafe ones are removed. */
  urlTransform?: UrlTransform | undefined;
  /** More that is done to the Markdown, and to the HTML that is made of it. */
  remarkPlugins?: PluggableList | undefined;
  rehypePlugins?: PluggableList | undefined;
}

export interface StreamingMarkdownProps extends MarkdownProps {
  /** More is still to come. */
  streaming?: boolean | undefined;
  /** New words fade in. (Never for somebody whose system asks for less motion.) */
  animate?: boolean | undefined;
  /** A caret stands at the end while more is to come. */
  caret?: boolean | undefined;
}

const NOTHING: PluggableList = [];
const NO_COMPONENTS: Components = {};

/** Markdown that is still being written. Give it the whole text so far, every time. */
export function StreamingMarkdown({
  text,
  streaming = false,
  animate = true,
  caret = true,
  ...props
}: StreamingMarkdownProps) {
  const { className, highlight, math, labels: own = ENGLISH, codeBlock = CodeBlock } = props;
  const onCopy = useRef(props.onCopyCode);
  onCopy.current = props.onCopyCode;
  const labels = useSame(own);
  const components = useSame(props.components ?? NO_COMPONENTS);
  const remarkPlugins = useSame(props.remarkPlugins ?? NOTHING);
  const rehypePlugins = useSame(props.rehypePlugins ?? NOTHING);
  const config = useMemo(
    () => ({ highlight, math, labels, CodeBlock: codeBlock, onCopyCode: (code: string) => onCopy.current?.(code) }),
    [highlight, math, labels, codeBlock],
  );
  const hasMath = !!math;
  const blocks = useMemo(() => prepare(text, { streaming, math: hasMath }), [text, streaming, hasMath]);
  const isOpenCode = !!blocks[blocks.length - 1]?.isOpenCode;
  const tail = useMemo(() => ({ animate, caret, isOpenCode }), [animate, caret, isOpenCode]);
  // (Footnotes have ids. Those of two texts in one page must not be the same.)
  const idPrefix = `smd${useId().replace(/\W/g, '')}-`;
  const shared = { hasMath, components, urlTransform: props.urlTransform, remarkPlugins, rehypePlugins, idPrefix };
  return (
    <ConfigContext.Provider value={config}>
      <div
        className={className ? `smd-root ${className}` : 'smd-root'}
        data-streaming={streaming || undefined}
        aria-busy={streaming || undefined}
      >
        {blocks.map(({ markdown }, i) => (
          <Block
            key={i}
            markdown={markdown}
            tail={streaming && i === blocks.length - 1 ? tail : undefined}
            {...shared}
          />
        ))}
        {streaming && caret && !blocks.length && <i className="smd-caret" aria-hidden="true" />}
      </div>
    </ConfigContext.Provider>
  );
}

/** Markdown that is complete. */
export const Markdown = (props: MarkdownProps) => <StreamingMarkdown {...props} />;

interface BlockProps extends Pick<MarkdownProps, 'components' | 'urlTransform'> {
  markdown: string;
  hasMath: boolean;
  remarkPlugins: PluggableList;
  rehypePlugins: PluggableList;
  idPrefix: string;
  /** How the last block is being written. Those before it are complete. */
  tail?: TailOptions | undefined;
}

/** One block. It is drawn again when its own Markdown has changed, and that of all but the last one never does. */
const Block = memo(function Block({ markdown, hasMath, idPrefix, tail, components, urlTransform, ...own }: BlockProps) {
  const remarkPlugins = [...(hasMath ? SYNTAX_WITH_MATH : SYNTAX), ...own.remarkPlugins];
  const rehypePlugins: PluggableList = tail ? [...own.rehypePlugins, [rehypeTail, tail]] : own.rehypePlugins;
  if (!markdown.trim()) return null;
  return (
    <TailContext.Provider value={tail}>
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        remarkRehypeOptions={{ clobberPrefix: idPrefix }}
        rehypePlugins={rehypePlugins}
        components={{ ...PARTS, ...components }}
        {...(urlTransform && { urlTransform })}
      >
        {markdown}
      </ReactMarkdown>
    </TailContext.Provider>
  );
});
