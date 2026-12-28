'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { wordsIn } from '../core/index.ts';
import { ENGLISH, type Highlight, type Labels } from './config.ts';

export interface CodeBlockProps {
  /** All of the code that has come so far. */
  code: string;
  /** What stands behind the opening fence, as it was written: `ts`, `Python`, or nothing. */
  language?: string | undefined;
  /** Its end has not come yet. */
  streaming?: boolean | undefined;
  /** What comes fades in. */
  animate?: boolean | undefined;
  /** A caret stands at the end of code that is being written. */
  caret?: boolean | undefined;
  highlight?: Highlight | undefined;
  labels?: Labels | undefined;
  onCopy?: ((code: string) => void) | undefined;
}

const COPIED_FOR = 1600;

/** A code block: its language, a button that copies it, and the code in its colours. */
export function CodeBlock({
  code,
  language = '',
  streaming = false,
  highlight,
  labels = ENGLISH,
  ...rest
}: CodeBlockProps) {
  // Lines that are complete are coloured. The one that is being written is not: with every character it could be read
  // another way, and its colours would flicker.
  const cut = streaming ? code.lastIndexOf('\n') + 1 : code.length;
  const done = code.slice(0, cut);
  const html = useMemo(() => highlight?.(done, language), [highlight, done, language]);
  const name = `language-${language.toLowerCase() || 'text'}`;
  return (
    <div className="smd-cb" data-streaming={streaming || undefined}>
      <div className="smd-cb-header">
        <span className="smd-cb-lang">{language || 'text'}</span>
        <CopyButton code={code} labels={labels} onCopy={rest.onCopy} />
      </div>
      <pre className={`smd-cb-pre ${name}`}>
        {html === undefined ? (
          <code className={name}>{done}</code>
        ) : (
          <code className={name} dangerouslySetInnerHTML={{ __html: html }} />
        )}
        {streaming && <LiveLine text={code.slice(cut)} line={done.split('\n').length} {...rest} />}
      </pre>
    </div>
  );
}

type LiveLineProps = Pick<CodeBlockProps, 'animate' | 'caret'> & { text: string; line: number };

/** (The keys have the number of the line, so that the words of the next one are new elements, and fade in.) */
function LiveLine({ text, line, animate = true, caret = true }: LiveLineProps) {
  return (
    <code className="smd-cb-tail">
      {wordsIn(text).map((word, i) =>
        animate && word.trim() ? (
          <span key={`${line}-${i}`} className="smd-fade">
            {word}
          </span>
        ) : (
          word
        ),
      )}
      {caret && <i className="smd-caret smd-caret-code" aria-hidden="true" />}
    </code>
  );
}

function CopyButton({ code, labels, onCopy }: { code: string; labels: Labels; onCopy: CodeBlockProps['onCopy'] }) {
  const [isCopied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      return; // (The browser does not allow it. The label says "copied" only when it is.)
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_FOR);
    onCopy?.(code);
  };
  return (
    <button type="button" className="smd-cb-copy" onClick={copy} data-copied={isCopied || undefined} aria-live="polite">
      {isCopied ? labels.copied : labels.copy}
    </button>
  );
}
