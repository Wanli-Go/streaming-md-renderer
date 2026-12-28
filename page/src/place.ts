import { useEffect, useState } from 'react';
import { EXAMPLES, type Example } from './texts.ts';

/** A text, and how much of it has come. */
export interface Place {
  text: string;
  at: number;
  /** When all of it has come: nothing follows any more. Somebody who is typing it is not done. */
  isAll: boolean;
}

/** A link to the page can have a place in it: `#at=120&text=…`. So somebody can prepare one, for a lesson or a question. */
function placeInLink(): Place | undefined {
  const asked = new URLSearchParams(location.hash.slice(1));
  const text = asked.get('text');
  return text ? { text, at: Math.min(Number(asked.get('at')) || 0, text.length), isAll: true } : undefined;
}

/** Nothing more will come. */
export const isWhole = ({ text, at, isAll }: Place): boolean => isAll && at >= text.length;

/** The place in an example where something is to be seen. */
export const placeIn = ({ text, at }: Example): Place => ({ text, at: text.indexOf(at) + at.length, isAll: true });

export const linkTo = ({ text, at }: Place): string =>
  `${location.href.split('#')[0]}#${new URLSearchParams({ at: String(at), text })}`;

export function usePlace() {
  const [place, setPlace] = useState<Place>(() => placeInLink() ?? placeIn(EXAMPLES[0]!));
  useEffect(() => {
    const look = () => setPlace((now) => placeInLink() ?? now);
    addEventListener('hashchange', look);
    return () => removeEventListener('hashchange', look);
  }, []);
  return [place, setPlace] as const;
}
