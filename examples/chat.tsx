/** A chat of one question, with the React components. */
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { highlight } from 'streaming-md-renderer/prism';
import { MarkdownSource, StreamingMarkdown } from 'streaming-md-renderer/react';
import 'streaming-md-renderer/styles.css';
import { textFrom } from './reading.ts';

const QUESTION = 'How do I read a **large** file in `Node.js`?';

function Chat() {
  const [answer, setAnswer] = useState('');
  const [isWriting, setWriting] = useState(false);
  const ask = async () => {
    setWriting(true);
    for await (const text of textFrom('/answer')) setAnswer(text);
    setWriting(false);
  };
  return (
    <>
      <MarkdownSource text={QUESTION} highlight={highlight} />
      <p>
        <button onClick={ask} disabled={isWriting}>
          Ask
        </button>
      </p>
      <StreamingMarkdown text={answer} streaming={isWriting} highlight={highlight} />
    </>
  );
}

createRoot(document.querySelector('#place')!).render(<Chat />);
