import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { useEffect, useState } from 'react';
import { seenIn, seenSoFar } from '../../../test/reading.ts';

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);
const withoutSpace = (text: string): string => text.replace(/\s+/g, '');

/** What a reader sees of a text, by a parser alone and by the library. It is what the tests go by, too. */
export const WAYS = {
  alone: (text: string) => withoutSpace(seenIn(parser.parse(text))),
  library: (text: string, isAll = false) => withoutSpace(seenSoFar(text, !isAll)),
};
export type Way = keyof typeof WAYS;

export interface Wrong {
  /** How many places have been looked at, of how many. Places are `step` characters apart. */
  done: number;
  places: number;
  step: number;
  /** For each place, whether something is seen there that is not seen in the end. */
  alone: boolean[];
  library: boolean[];
}

const MOST_PLACES = 1500;
const SLICE = 8;

/**
 * Looks at every beginning of a text: is what one sees a beginning of what one sees in the end? It takes a while, so it
 * is done bit by bit, and the page stays quick.
 */
export function useWrongPlaces(text: string, isAll: boolean): Wrong {
  const [found, setFound] = useState<{ text: string; wrong: Wrong }>();
  useEffect(() => {
    const step = Math.ceil(text.length / MOST_PLACES);
    const places = Math.floor(text.length / step);
    const whole = { alone: WAYS.alone(text), library: WAYS.library(text, isAll) };
    const wrong: Wrong = { done: 0, places, step, alone: [], library: [] };
    let shownAt = 0;
    const go = () => {
      const begin = performance.now();
      while (wrong.done < places && performance.now() - begin < SLICE) {
        const start = text.slice(0, ++wrong.done * step);
        for (const way of ['alone', 'library'] as const) wrong[way].push(!whole[way].startsWith(WAYS[way](start)));
      }
      if (wrong.done === places || begin - shownAt > 150) {
        shownAt = begin;
        setFound({ text, wrong: { ...wrong } });
      }
      if (wrong.done < places) timer = setTimeout(go, SLICE);
    };
    let timer = setTimeout(go, 200);
    return () => clearTimeout(timer);
  }, [text, isAll]);
  return found?.text === text ? found.wrong : { done: 0, places: 0, step: 1, alone: [], library: [] };
}
