import { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Markdown } from '../../../src/react/index.ts';
import { CUT_NAMES, CUTS, piecesOf, type Cut } from '../cutting.ts';
import { SHORT } from '../texts.ts';
import { readPieceByPiece } from './piecewise.ts';

/** Why a text is not read piece by piece. */
export function Pieces() {
  const [cut, setCut] = useState<Cut>('fours');
  const [round, setRound] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- (Pieces by chance are others each time.)
  const pieces = useMemo(() => piecesOf(SHORT, cut), [cut, round]);
  const plugin = useMemo(() => () => () => readPieceByPiece(pieces), [pieces]);
  return (
    <section>
      <h2>Why not read each piece as it comes?</h2>
      <p>
        It would be the obvious thing to do. But where a text is cut is decided by the model and its server, and nobody
        asks the Markdown. One server sends lines, another one words, a third whatever it has at the moment. A piece
        does not know that it stands in the middle of a bold word, or that the <code>-</code> in it begins a list.
      </p>
      <p>
        Choose how this short text comes. On the left each piece is read alone, and put behind the ones before. On the
        right it is the whole text so far that is read, so the cuts make no difference.
      </p>
      <div className="row">
        {CUTS.map((it) => (
          <button
            key={it}
            type="button"
            aria-pressed={cut === it}
            onClick={() => {
              setCut(it);
              setRound(round + 1);
            }}
          >
            {CUT_NAMES[it]}
          </button>
        ))}
      </div>
      <pre className="cuts" aria-label="The text in its pieces">
        {pieces.map((piece, i) => (
          <span key={i}>{piece}</span>
        ))}
      </pre>
      <div className="panes short">
        <div className="pane">
          <h3>Piece by piece</h3>
          <div className="smd-root">
            <ReactMarkdown remarkPlugins={[plugin]}>{''}</ReactMarkdown>
          </div>
        </div>
        <div className="pane">
          <h3>The whole text, each time</h3>
          <div>
            <Markdown text={SHORT} />
          </div>
        </div>
      </div>
    </section>
  );
}
