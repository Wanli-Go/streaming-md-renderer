import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { highlight, resolveLanguage } from './prism';
import { segmentText } from './rehypeStreaming';

export interface CodeBlockProps {
  /** Full code text received so far. */
  code: string;
  /** Fence info string, e.g. "ts" or "python". */
  language?: string;
  /** True while the fence is still open: the last line is typed in live. */
  streaming?: boolean;
  /** Fade in newly arrived characters of the live line. */
  animate?: boolean;
  /** Show the streaming caret after the live line. */
  caret?: boolean;
  locale?: 'en' | 'zh';
  onCopy?: (code: string) => void;
}

const LABELS = {
  en: { copy: 'Copy', copied: 'Copied' },
  zh: { copy: '复制', copied: '已复制' },
};

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language,
  streaming = false,
  animate = true,
  caret = true,
  locale = 'en',
  onCopy,
}) => {
  const lang = resolveLanguage(language);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // While streaming, only completed lines are highlighted; the live line is
  // rendered as plain fading text and re-highlighted once its newline arrives.
  const cut = streaming ? code.lastIndexOf('\n') : code.length;
  const done = cut === -1 ? '' : code.slice(0, cut);
  const tail = streaming ? code.slice(cut + 1) : '';
  const html = useMemo(() => highlight(done, lang), [done, lang]);
  // Keys include the line number so the first word of a new line mounts fresh
  // (and fades in) instead of recycling the previous line's span.
  const line = streaming ? code.split('\n').length : 0;

  const copy = useCallback(() => {
    navigator.clipboard?.writeText(code).then(
      () => {
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1600);
        onCopy?.(code);
      },
      () => undefined,
    );
  }, [code, onCopy]);

  const labels = LABELS[locale] ?? LABELS.en;
  const langClass = `language-${lang || 'text'}`;

  return (
    <div className="smd-cb" data-streaming={streaming || undefined}>
      <div className="smd-cb-header">
        <span className="smd-cb-lang">{language?.trim() || 'text'}</span>
        <button type="button" className="smd-cb-copy" onClick={copy} data-copied={copied || undefined}>
          {copied ? labels.copied : labels.copy}
        </button>
      </div>
      <pre className={`smd-cb-pre ${langClass}`}>
        <code
          className={langClass}
          dangerouslySetInnerHTML={{ __html: html + (streaming && cut !== -1 ? '\n' : '') }}
        />
        {streaming && (
          <code className="smd-cb-tail">
            {segmentText(tail).map((piece, i) =>
              animate && piece.trim() ? (
                <span key={`${line}-${i}`} className="smd-fade">
                  {piece}
                </span>
              ) : (
                <React.Fragment key={`${line}-${i}`}>{piece}</React.Fragment>
              ),
            )}
            {caret && <i className="smd-caret smd-caret-code" aria-hidden="true" />}
          </code>
        )}
      </pre>
    </div>
  );
};

export default CodeBlock;
