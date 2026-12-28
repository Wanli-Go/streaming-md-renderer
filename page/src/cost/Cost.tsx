import { useMemo, useState } from 'react';
import { prepare } from '../../../src/core/index.ts';
import { isWhole, type Place } from '../place.ts';
import { Chart } from './Chart.tsx';
import { BEFORE, measure, type Point } from './measure.tsx';

/** What reading everything each time costs, and what one saves with blocks. */
export function Cost({ place }: { place: Place }) {
  const { text, at } = place;
  const [points, setPoints] = useState<Point[]>(BEFORE);
  const [is, setIs] = useState<'before' | 'running' | 'measured'>('before');
  const isStreaming = !isWhole(place);
  const blocks = useMemo(
    () => prepare(text.slice(0, at), { streaming: isStreaming, math: true }),
    [text, at, isStreaming],
  );
  const run = async () => {
    setIs('running');
    setPoints([]);
    await measure(setPoints);
    setIs('measured');
  };
  return (
    <section>
      <h2>Does it not cost too much to read everything each time?</h2>
      <p>
        It would. With every word, all words before it are read again, and the longer an answer gets, the slower it
        comes. But Markdown has a mercy: what stands above a blank line is mostly settled. So the text is cut into
        blocks, which takes little more than looking at the beginning of each line, and only the last block is read and
        drawn again. All others are what they were.
      </p>
      <div className="panes even">
        <div>
          <h3>The text above, as far as it has come, in its blocks</h3>
          <ol className="blocks">
            {blocks.map(({ source }, i) => {
              const isLast = isStreaming && i === blocks.length - 1;
              return (
                <li key={i} className={isLast ? 'open' : ''}>
                  <code>{source.trim().split('\n')[0]}</code>
                  <span>{isLast ? 'is being written' : 'settled'}</span>
                </li>
              );
            })}
          </ol>
        </div>
        <div>
          <h3>One more word, in a text of this length</h3>
          <Chart points={points} />
          <div className="row">
            <button type="button" onClick={run} disabled={is === 'running'}>
              {is === 'running' ? 'Measuring…' : 'Measure it here'}
            </button>
            <span className="quiet">
              {is === 'measured'
                ? 'Measured just now, in your browser.'
                : 'Measured on one computer, in December 2026.'}
            </span>
          </div>
        </div>
      </div>
      <p>
        One has to cut with care. A blank line in a list, or in code, does not end it, and if a cut is made there, the
        second half is read as something else. Where that is not certain, there is no cut: a block that is too large
        costs a little time, but one that is too small is wrong.
      </p>
    </section>
  );
}
