import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { StreamingMarkdown } from '../src';
import { useStreamingMarkdown as useLegacyStreaming } from '../src/legacy';

const SAMPLE = `## 闭包 Closures

A closure is a function that **remembers its *lexical* scope**, even when invoked elsewhere — see [MDN](https://developer.mozilla.org/).

- keeps a reference to its \`lexical environment\`
- each call creates a **new** environment
  1. counters stay independent

\`\`\`python
def make_counter():
    count = 0
    def next():
        nonlocal count
        count += 1
        return count
    return next
\`\`\`

| Concept | Meaning |
|---------|---------|
| Scope   | where a variable is visible |
| Closure | function + captured scope |

The area is \\(\\pi r^2\\) and

\\[
E = mc^2
\\]

完成。`;

type Mode = 'char' | 'word' | 'four' | 'line' | 'random';

function chunk(text: string, mode: Mode): string[] {
  switch (mode) {
    case 'char':
      return [...text];
    case 'word':
      return text.match(/\s+|[^\s]+/g) ?? [];
    case 'four':
      return text.match(/[\s\S]{1,4}/g) ?? [];
    case 'line':
      return text.split(/(?<=\n)/);
    case 'random': {
      const out: string[] = [];
      for (let i = 0; i < text.length; ) {
        const n = 1 + Math.floor(Math.random() * 12);
        out.push(text.slice(i, i + n));
        i += n;
      }
      return out;
    }
  }
}

function Demo() {
  const [source, setSource] = useState(SAMPLE);
  const [mode, setMode] = useState<Mode>('line');
  const [delay, setDelay] = useState(25);
  const [animate, setAnimate] = useState(true);
  const [text, setText] = useState('');
  const [streaming, setStreaming] = useState(false);
  const legacy = useLegacyStreaming({ reduceMotion: !animate });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const run = () => {
    clearTimeout(timer.current);
    legacy.reset();
    setText('');
    setStreaming(true);
    const pieces = chunk(source, mode);
    let i = 0;
    let acc = '';
    const tick = () => {
      if (i >= pieces.length) return setStreaming(false);
      acc += pieces[i];
      legacy.appendChunk(pieces[i]);
      setText(acc);
      i++;
      timer.current = setTimeout(tick, delay);
    };
    tick();
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="wrap">
      <h1>Chunking playground</h1>
      <p className="sub">The same stream, cut the way different providers cut it. Left: the 0.2 chunk tokenizer. Right: 0.3 (full-text parse + tail repair).</p>
      <div className="bar">
        <label>
          chunks
          <select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
            <option value="line">per line (local servers)</option>
            <option value="word">per word</option>
            <option value="four">4 characters (OpenAI-like)</option>
            <option value="char">per character</option>
            <option value="random">random 1–12</option>
          </select>
        </label>
        <label>
          delay ms
          <input type="number" min={0} max={400} value={delay} onChange={(e) => setDelay(Number(e.target.value))} style={{ width: 70 }} />
        </label>
        <label>
          <input type="checkbox" checked={animate} onChange={(e) => setAnimate(e.target.checked)} /> fade-in
        </label>
        <button className="primary" onClick={run} disabled={streaming}>
          {streaming ? 'Streaming…' : 'Stream'}
        </button>
      </div>
      <textarea value={source} onChange={(e) => setSource(e.target.value)} spellCheck={false} />
      <div className="cols">
        <section className="panel legacy">
          <h2>
            0.2 tokenizer <span className="badge bad">chunk-dependent</span>
          </h2>
          {legacy.rendered}
        </section>
        <section className="panel">
          <h2>
            0.3 renderer <span className="badge good">chunk-independent</span>
          </h2>
          <StreamingMarkdown text={text} streaming={streaming} animate={animate} />
        </section>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
