import { closersOf } from './emphasis.ts';
import { wordsOf, type Tail } from './tail.ts';

/** How a formula begins, and "$HOME" and "$5" do not. */
const LIKE_MATH = /^(?:[\\({|-]|[a-z](?![a-z])|\d+[\\^_{])/i;
/** Words, one after the other, that are not in `\text{…}`. Whatever began before them was no formula. */
const isProse = (text: string): boolean => /\s[a-z]{2,} [a-z]{2,}\s/i.test(text.replace(/\{[^}]*\}?/g, ''));

/** A formula that has not been closed. Its source would be shown, and be gone when the formula takes its place. */
export function hideOpenMath(tail: Tail): boolean {
  if (!tail.hasMath) return false;
  const { text, spans, openCode } = wordsOf(tail);
  // (An open `\(` reads as a bracket behind a backslash.)
  const isCovered = (at: number) =>
    spans.some(({ kind, from, to }) => from <= at && at < to && !(kind === 'escaped' && from === at));
  for (const { 0: opener, index } of text.matchAll(/\\[([]|\$\$?/g)) {
    if (isCovered(index) || (openCode && openCode.at <= index)) continue;
    const rest = text.slice(index + opener.length);
    if (opener === '$' && rest && (!LIKE_MATH.test(rest) || isProse(rest))) continue;
    tail.draft.change('open-math', tail.from + index, tail.from + text.length);
    return true;
  }
  return false;
}

/**
 * A link that has not come to its end, `[the docs](https://exa`: its words stay, and what is around them is hidden. A
 * picture is hidden altogether.
 */
export function openLinks(tail: Tail): void {
  const { draft, from } = tail;
  const { covered } = wordsOf(tail);
  // (From the last to the first, so that no change moves what is still to be hidden.)
  for (const { open, close } of openBrackets(covered, covered.lastIndexOf('\n') + 1).reverse()) {
    const isPicture = covered[open - 1] === '!';
    if (isPicture || covered[open + 1] === '^') {
      draft.change('open-link', from + open - (isPicture ? 1 : 0), draft.text.length);
      continue;
    }
    if (close !== undefined) draft.change('open-link', from + close, draft.text.length);
    draft.change('open-link', from + open, from + open + 1);
  }
  const autolink = /<[a-z][a-z0-9+.-]+:[^\s<>]*$/i.exec(wordsOf(tail).text);
  if (autolink) draft.change('open-link', from + autolink.index, from + autolink.index + 1);
}

interface Bracket {
  open: number;
  close?: number;
}

/** Every `[` that is not closed, and the last one that is closed but may go on: `[a]`, `[a](b`, `[a][b`. */
function openBrackets(covered: string, from: number): Bracket[] {
  const open: Bracket[] = [];
  for (let i = from; i < covered.length; i++) {
    if (covered[i] === '[') open.push({ open: i });
    if (covered[i] !== ']' || !open.length) continue;
    const last = open.pop()!;
    // (`[^1]` is complete, and so is the label in `[the docs][a]`.)
    const isComplete = covered[last.open + 1] === '^' || covered[last.open - 1] === ']';
    if (!isComplete && mayGoOn(covered, i + 1)) return [...open, { ...last, close: i }];
  }
  return open;
}

function mayGoOn(covered: string, at: number): boolean {
  if (at === covered.length || covered[at] === '(') return !covered.includes('\n', at);
  return covered[at] === '[' && !/[\]\n]/.test(covered.slice(at));
}

/** A code span that has not been closed is closed. */
export function closeCode(tail: Tail): string {
  const { text, openCode } = wordsOf(tail);
  if (!openCode) return '';
  const { at, ticks } = openCode;
  const code = text.slice(at + ticks);
  // (What stands at its end may be a part of the backticks that close it.)
  const half = /`*\s*$/.exec(code)!;
  if (half[0]) tail.draft.change('open-code', tail.from + at + ticks + half.index, tail.from + text.length);
  if (code.slice(0, half.index).trim()) return '`'.repeat(ticks);
  tail.draft.change('open-code', tail.from + at, tail.draft.text.length);
  return '';
}

/** Marks that have only just come, and other characters that may be the beginning of something: `![`, `<br>`, `\(`. */
const FRESH = /(?:[*_~]+|(?<=^|\s)!|<(?:b(?:r\s*\/?)?)?|\\|\$)\s*$/i;

/**
 * What is still open is closed: `**bol` becomes `**bol**`. The last to begin is the first to end. Whether marks at the
 * very end, `**` or `_`, begin or end something, nobody knows yet: they are hidden, unless they end what is open.
 */
export function closeEmphasis(tail: Tail, code: string): void {
  const { draft } = tail;
  const { text, covered } = wordsOf(tail);
  const fresh = code ? null : FRESH.exec(covered);
  const end = (fresh ? text.slice(0, fresh.index) : text).trimEnd().length;
  const closers = closersOf(text.slice(0, end), covered.slice(0, end));
  if (fresh && fresh[0].trim() === closers && fresh.index === end) return;
  if (code) draft.change('open-code', tail.from + end, tail.from + end, code);
  if (fresh) draft.change('fresh-delimiter', tail.from + end, draft.text.length);
  draft.change('open-emphasis', tail.from + end + code.length, tail.from + end + code.length, closers);
}
