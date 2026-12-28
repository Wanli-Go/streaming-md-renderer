import { run } from '../spans.ts';

/** `*`, `_` or `~` that stand together, and what they can do. */
interface Marks {
  char: string;
  /** How many there were, and how many are not used up yet. */
  length: number;
  left: number;
  canOpen: boolean;
  canClose: boolean;
}

const isSpace = (char: string): boolean => /^\s?$/.test(char);
const isPunctuation = (char: string): boolean => /[\p{P}\p{S}]/u.test(char);

/** What the marks at `at` can do goes by what stands on both sides of them (the "flanking" rules of CommonMark). */
function marksAt(text: string, at: number): Marks {
  const char = text[at]!;
  const length = run(text, at);
  const before = text[at - 1] ?? '';
  const after = text[at + length] ?? '';
  const isLeft = !isSpace(after) && (!isPunctuation(after) || isSpace(before) || isPunctuation(before));
  const isRight = !isSpace(before) && (!isPunctuation(before) || isSpace(after) || isPunctuation(after));
  // (In snake_case the `_` is a letter like any other.)
  const isWord = char === '_';
  const canOpen = isLeft && (!isWord || !isRight || isPunctuation(before));
  const canClose = isRight && (!isWord || !isLeft || isPunctuation(after));
  return { char, length, left: length, canOpen, canClose };
}

/** Whether they belong together. (The rule of three: in `**a*b**` the last two do not close the one in the middle.) */
function fit(opener: Marks, closer: Marks): boolean {
  if (opener.char !== closer.char) return false;
  if (opener.char === '~') return opener.length === closer.length;
  const isEither = (opener.canOpen && opener.canClose) || (closer.canOpen && closer.canClose);
  const sum = opener.length + closer.length;
  return !(isEither && sum % 3 === 0 && opener.length % 3 !== 0);
}

/**
 * What has to be put at the end of a text so that nothing in it is open: the way a parser goes through emphasis, but
 * where that gives up on what was never closed, this closes it.
 */
export function closersOf(text: string, covered: string): string {
  const open: Marks[] = [];
  for (let i = 0; i < covered.length; i++) {
    if (!'*_~'.includes(covered[i]!)) continue;
    const marks = marksAt(text, i);
    i += marks.length - 1;
    // (One `~` alone mostly means "about", and is left to the parser.)
    if (marks.char === '~' && marks.length !== 2) continue;
    if (marks.canClose) close(open, marks);
    if (marks.left && marks.canOpen) open.push(marks);
  }
  return open
    .reverse()
    .map(({ char, left }) => char.repeat(left))
    .join('');
}

function close(open: Marks[], closer: Marks): void {
  while (closer.left) {
    let at = open.length - 1;
    while (at >= 0 && !fit(open[at]!, closer)) at--;
    if (at < 0) return;
    const opener = open[at]!;
    const used = opener.left >= 2 && closer.left >= 2 ? 2 : 1;
    opener.left -= used;
    closer.left -= used;
    // (What began in between and was not closed is no emphasis.)
    open.length = opener.left ? at + 1 : at;
  }
}
