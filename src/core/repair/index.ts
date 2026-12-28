import type { Draft } from '../change.ts';
import { leavesOf } from '../leaves.ts';
import { readLines, type Line } from '../lines.ts';
import { hideHalfFence, hideLoneMarker, hideTableHead } from './lines.ts';
import type { Tail } from './tail.ts';
import { closeCode, closeEmphasis, hideOpenMath, openLinks } from './words.ts';

/**
 * Makes the end of a text fit to be shown while it is being written. What a model has written there so far is mostly
 * not Markdown yet: `**bol` shows its asterisks, `[docs](htt` its brackets, `| a | b |` its bars. Each rule takes one
 * of these, and hides or closes what the reader should not see. Nothing before the end is touched.
 */
export function repair(draft: Draft, hasMath: boolean): { isOpenCode: boolean } {
  const { lines, open } = readLines(draft.text, hasMath);
  if (open?.kind === 'fence') return { isOpenCode: !hideHalfFence(draft, lines, hasMath ? open.from : -1) };
  while (lines[lines.length - 1]?.kind === 'blank') lines.pop();
  const tail = tailOf(draft, lines, hasMath);
  const isInMath = !!tail && hideOpenMath(tail);
  if (!isInMath && (hideTableHead(draft, lines) || hideLoneMarker(draft, lines))) return { isOpenCode: false };
  if (!tail) return { isOpenCode: false };
  openLinks(tail);
  closeEmphasis(tail, closeCode(tail));
  // (With all of that hidden, there may be nothing left behind the marker.)
  hideLoneMarker(draft, lines);
  return { isOpenCode: false };
}

/** The words that the text ends with, if it ends with words. */
function tailOf(draft: Draft, lines: readonly Line[], hasMath: boolean): Tail | undefined {
  const leaf = leavesOf(lines).pop();
  if (!leaf || leaf.to !== lines[lines.length - 1]!.to) return undefined;
  const isRow = leaf.kind === 'row';
  const cell = isRow ? draft.text.slice(leaf.from, leaf.to).search(/(?<!\\)\|(?!.*(?<!\\)\|)/) + 1 : 0;
  return { draft, from: leaf.from + cell, hasMath };
}
