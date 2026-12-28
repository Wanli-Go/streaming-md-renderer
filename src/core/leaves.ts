import type { Line } from './lines.ts';

/** A stretch of words that Markdown reads as one: a paragraph, a heading, the words of a list item, a row of a table. */
export interface Leaf {
  from: number;
  to: number;
  kind: 'text' | 'heading' | 'row';
}

/** The leaves of a text. What marks begin and do not end in one of them, they do not end in the next one either. */
export function leavesOf(lines: readonly Line[]): Leaf[] {
  const leaves: Leaf[] = [];
  for (const { kind, words, to, goesOn } of lines) {
    if (kind !== 'text' && kind !== 'heading' && kind !== 'row') continue;
    if (goesOn) leaves[leaves.length - 1]!.to = to;
    else leaves.push({ from: words, to, kind });
  }
  return leaves;
}
