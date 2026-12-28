import type { Wrong } from './wrong.ts';

/** Places that stand beside each other become one mark. */
function marksOf(wrong: readonly boolean[]): string {
  let marks = '';
  for (let from = 0; from < wrong.length; from++) {
    if (!wrong[from]) continue;
    let to = from;
    while (wrong[to]) to++;
    marks += `M${from} 0H${to}V1H${from}Z`;
    from = to;
  }
  return marks;
}

function Lane({ name, wrong, places }: { name: string; wrong: readonly boolean[]; places: number }) {
  const count = wrong.filter(Boolean).length;
  const isDone = places > 0 && wrong.length === places;
  const found = `${count || 'none'} of ${places} places`;
  return (
    <div className="lane">
      <p>
        {name} <output>{isDone ? found : places ? `${Math.floor((100 * wrong.length) / places)} %` : ''}</output>
      </p>
      <svg viewBox={`0 0 ${places || 1} 1`} preserveAspectRatio="none" role="img" aria-label={`${name} ${found}`}>
        <path d={marksOf(wrong)} />
      </svg>
    </div>
  );
}

interface StripProps {
  text: string;
  at: number;
  wrong: Wrong;
  onPlace: (at: number) => void;
}

/** The way through the text, and above it where one would see something that is not so in the end. */
export function Strip({ text, at, wrong, onPlace }: StripProps) {
  return (
    <div className="strip">
      <Lane name="A parser alone shows something wrong at" wrong={wrong.alone} places={wrong.places} />
      <Lane name="This library, at" wrong={wrong.library} places={wrong.places} />
      <input
        type="range"
        min={0}
        max={text.length}
        value={at}
        aria-label="How much of the text has come"
        aria-valuetext={`${at} of ${text.length} characters`}
        onChange={({ target }) => onPlace(Number(target.value))}
      />
    </div>
  );
}
