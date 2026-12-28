import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { prepare } from '../../../src/core/index.ts';
import { Katex } from '../../../src/katex/index.ts';
import { highlight } from '../../../src/prism/index.ts';
import { StreamingMarkdown } from '../../../src/react/index.ts';
import { CUT_NAMES, CUTS, piecesOf, type Cut } from '../cutting.ts';
import { isWhole, linkTo, placeIn, type Place } from '../place.ts';
import { EXAMPLES } from '../texts.ts';
import { usePlaying } from '../usePlaying.ts';
import { Alone } from './Alone.tsx';
import { Changes } from './Changes.tsx';
import { Source } from './Source.tsx';
import { Strip } from './Strip.tsx';
import { useWrongPlaces } from './wrong.ts';

const EVERY = 60;

interface BenchProps {
  place: Place;
  onPlace: (place: Place) => void;
}

/** A text that can be stopped at any character, what a parser makes of it, and what the library shows. */
export function Bench({ place, onPlace }: BenchProps) {
  const { text, at, isAll } = place;
  const [cut, setCut] = useState<Cut>('words');
  const wrong = useWrongPlaces(text, isAll);
  const ends = useMemo(() => {
    let end = 0;
    return piecesOf(text, cut).map((piece) => (end += piece.length));
  }, [text, cut]);
  const isAtEnd = at >= text.length;
  const isStreaming = !isWhole(place);
  const go = (to: number) => onPlace({ text, at: Math.min(Math.max(to, 0), text.length), isAll: true });
  const { isPlaying, setPlaying } = usePlaying(() => {
    const next = ends.find((end) => end > at);
    if (next !== undefined) go(next);
    return next !== undefined && next < text.length;
  }, EVERY);
  const block = useMemo(
    () => prepare(text.slice(0, at), { streaming: isStreaming, math: true }).at(-1),
    [text, at, isStreaming],
  );
  const nextWrong = wrong.alone.findIndex((it, i) => it && (i + 1) * wrong.step > at);
  const stop = (to: number) => {
    setPlaying(false);
    go(to);
  };
  return (
    <div className="bench">
      <div className="row">
        {EXAMPLES.map((example) => (
          <button
            key={example.name}
            type="button"
            aria-pressed={text === example.text}
            onClick={() => {
              setPlaying(false);
              onPlace(placeIn(example));
            }}
          >
            {example.name}
          </button>
        ))}
        <span className="quiet">or change the text as you like:</span>
      </div>
      <Source
        text={text}
        at={at}
        onChange={(changed, to) => {
          setPlaying(false);
          onPlace({ text: changed, at: to, isAll: false });
        }}
        onPlace={stop}
      />
      <Strip text={text} at={at} wrong={wrong} onPlace={stop} />
      <div className="row controls">
        <button
          type="button"
          className="main"
          onClick={() => {
            if (!isPlaying && isAtEnd) go(0);
            setPlaying(!isPlaying);
          }}
        >
          {isPlaying ? 'Stop' : 'Write it'}
        </button>
        <label>
          in{' '}
          <select value={cut} onChange={({ target }) => setCut(target.value as Cut)}>
            {CUTS.map((it) => (
              <option key={it} value={it}>
                {CUT_NAMES[it]}
              </option>
            ))}
          </select>
        </label>
        <span className="pair">
          <button type="button" onClick={() => stop(at - 1)} disabled={!at} aria-label="One character back">
            ←
          </button>
          <button type="button" onClick={() => stop(at + 1)} disabled={isAtEnd} aria-label="One character on">
            →
          </button>
        </span>
        <button type="button" onClick={() => stop((nextWrong + 1) * wrong.step)} disabled={nextWrong < 0}>
          Next place where the parser is wrong
        </button>
        <output className="quiet">
          {at} of {text.length} characters
        </output>
        <LinkButton place={place} />
        <label className={isAtEnd ? '' : 'away'}>
          <input
            type="checkbox"
            checked={isAll}
            disabled={!isAtEnd}
            onChange={({ target }) => onPlace({ ...place, isAll: target.checked })}
          />{' '}
          that is all of it
        </label>
      </div>
      <div className="panes">
        <Pane name="A parser alone" at={at} isWrong={isStreaming && wrong.alone[Math.ceil(at / wrong.step) - 1]}>
          <Alone text={text.slice(0, at)} />
        </Pane>
        <Pane name="This library" at={at} isWrong={isStreaming && wrong.library[Math.ceil(at / wrong.step) - 1]}>
          <StreamingMarkdown
            text={text.slice(0, at)}
            streaming={isStreaming}
            animate={isPlaying}
            caret={false}
            highlight={highlight}
            math={Katex}
          />
        </Pane>
      </div>
      <Changes block={block} />
    </div>
  );
}

interface PaneProps {
  name: string;
  at: number;
  /** Something is seen that is not so in the end. */
  isWrong: boolean | undefined;
  children: ReactNode;
}

/** Its height does not change, whatever is in it, and it stays at the end of the text. */
function Pane({ name, at, isWrong, children }: PaneProps) {
  const view = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    view.current!.scrollTop = view.current!.scrollHeight;
  }, [at]);
  return (
    <section className="pane">
      <h3>
        {name}
        {isWrong && <span className="wrong"> shows something here that is not so in the end</span>}
      </h3>
      <div ref={view} tabIndex={0} aria-label={name}>
        {children}
      </div>
    </section>
  );
}

function LinkButton({ place }: { place: Place }) {
  const [copied, setCopied] = useState('');
  const link = linkTo(place);
  const copy = async () => {
    history.replaceState(null, '', link);
    await navigator.clipboard?.writeText(link).catch(() => undefined);
    setCopied(link);
  };
  return (
    <button type="button" onClick={copy}>
      {copied === link ? 'It is copied, and stands in the address bar' : 'Link to just this'}
    </button>
  );
}
