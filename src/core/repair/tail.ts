import type { Draft } from '../change.ts';
import { cover, spansIn, type Spans } from '../spans.ts';

/** The end of a text that is still being written. */
export interface Tail {
  draft: Draft;
  /** Where the words begin that are being written: the last paragraph, item, or cell. */
  from: number;
  hasMath: boolean;
}

/** The words that are being written, as they are now, and covered. */
export function wordsOf({ draft, from, hasMath }: Tail): { text: string; covered: string } & Spans {
  const text = draft.text.slice(from);
  const spans = spansIn(text, hasMath);
  return { text, covered: cover(text, spans), ...spans };
}
