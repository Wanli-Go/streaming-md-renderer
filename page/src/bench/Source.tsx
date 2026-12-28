import { useLayoutEffect, useRef } from 'react';

interface SourceProps {
  text: string;
  /** How much of it has come. */
  at: number;
  onChange: (text: string, at: number) => void;
  onPlace: (at: number) => void;
}

/**
 * The text, to be changed. What has come of it is dark, and the rest is faint. A field cannot show that, so it lies over
 * the same text, and its own is not to be seen. Where the reader clicks, there the text ends for now.
 */
export function Source({ text, at, onChange, onPlace }: SourceProps) {
  const view = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    // (The end is kept in sight, and the page itself does not move for it.)
    const [frame, mark] = [view.current!, end.current!];
    const top = mark.offsetTop - frame.scrollTop;
    if (top < 0 || top > frame.clientHeight - 40) frame.scrollTop = mark.offsetTop - frame.clientHeight / 2;
  }, [at, text]);
  return (
    <div className="source" ref={view}>
      <div className="source-text">
        <pre aria-hidden="true">
          {text.slice(0, at)}
          <span ref={end} className="source-end" />
          <span className="source-rest">{text.slice(at)}</span>
          {'\n'}
        </pre>
        <textarea
          aria-label="The text. Click into it, and it ends there for now."
          value={text}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onChange={({ target }) => onChange(target.value, target.selectionStart)}
          onClick={({ currentTarget }) => {
            if (currentTarget.selectionStart === currentTarget.selectionEnd) onPlace(currentTarget.selectionStart);
          }}
        />
      </div>
    </div>
  );
}
