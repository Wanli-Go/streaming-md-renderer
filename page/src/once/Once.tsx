import { useState } from 'react';
import { StreamingMarkdown } from '../../../src/react/index.ts';
import { piecesOf } from '../cutting.ts';
import { usePlaying } from '../usePlaying.ts';

const TEXT =
  'Every word of this paragraph **fades in when it comes**, and then it stays as it is. ' +
  'While it is being written, select some words on each side, and see *what becomes of that*.';
const PIECES = piecesOf(TEXT, 'words');
/** (Slowly, so that nothing flashes more than three times in a second.) */
const EVERY = 380;

/** How a word fades in once, and never again. */
export function Once() {
  const [count, setCount] = useState(PIECES.length);
  const { isPlaying, setPlaying } = usePlaying(() => {
    setCount((now) => Math.min(now + 1, PIECES.length));
    return count + 1 < PIECES.length;
  }, EVERY);
  const text = PIECES.slice(0, count).join('');
  const isWriting = count < PIECES.length;
  const hasLittleMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <section>
      <h2>How does a word fade in once, and never again?</h2>
      <p>
        With every piece, the last paragraph is made anew. If the page is given the new one in place of the old, all of
        its words are new, and all of them fade in again. A selection in it is gone, too.
      </p>
      <p>
        So each word gets an element of its own, and the new paragraph is compared with the old one: the first word with
        the first, the second with the second. What was there stays, as the same element, and an animation only begins
        when an element is made. Nobody has to remember which words were there before. React does this comparing by
        itself.
      </p>
      <div className="row">
        <button
          type="button"
          className="main"
          onClick={() => {
            setCount(0);
            setPlaying(true);
          }}
          disabled={isPlaying}
        >
          Write it
        </button>
        <span className="quiet">
          {hasLittleMotion && 'Your system asks for less motion, so nothing fades here. The selections still differ.'}
        </span>
      </div>
      <div className="panes short once">
        <div className="pane">
          <h3>A new paragraph each time</h3>
          <div>
            <StreamingMarkdown key={count} text={text} streaming={isWriting} caret={false} />
          </div>
        </div>
        <div className="pane">
          <h3>The same paragraph, with what is new</h3>
          <div>
            <StreamingMarkdown text={text} streaming={isWriting} caret={false} />
          </div>
        </div>
      </div>
    </section>
  );
}
