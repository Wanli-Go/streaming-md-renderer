/**
 * What in a stretch of words is not to be read as Markdown: code, formulas, addresses, tags of HTML, and characters
 * behind a backslash. A `*` means nothing in there.
 */
export interface Span {
  kind: 'code' | 'math' | 'escaped' | 'address' | 'tag';
  from: number;
  to: number;
}

export interface Spans {
  spans: Span[];
  /** Code that has not been closed: where it begins, and how many backticks close it. */
  openCode?: { at: number; ticks: number };
}

const AUTOLINK = /<[a-z][a-z0-9+.-]{1,31}:[^\s<>]*>/iy;
const TAG = /<\/?[a-z][a-z0-9-]*(?:\s[^<>]*)?\/?>/iy;
const ESCAPABLE = /[!-/:-@[-`{-~]/;

function found(pattern: RegExp, text: string, at: number): string {
  pattern.lastIndex = at;
  return pattern.exec(text)?.[0] ?? '';
}

export function spansIn(text: string, hasMath: boolean): Spans {
  const spans: Span[] = [];
  const lastEnd = { '\\)': text.lastIndexOf('\\)'), '\\]': text.lastIndexOf('\\]') };
  let brackets = 0;
  for (let i = 0; i < text.length;) {
    const char = text[i]!;
    let to = i + 1;
    let kind: Span['kind'] | undefined;
    if (char === '`') {
      const ticks = run(text, i);
      to = closingTicks(text, i + ticks, ticks);
      if (to === -1) return { spans, openCode: { at: i, ticks } };
      kind = 'code';
    } else if (char === '\\') {
      const closer = text[i + 1] === '(' ? '\\)' : text[i + 1] === '[' ? '\\]' : undefined;
      const end = hasMath && closer && lastEnd[closer] > i ? text.indexOf(closer, i + 2) + 2 : -1;
      const isEscaped = ESCAPABLE.test(text[i + 1] ?? '');
      kind = end !== -1 ? 'math' : isEscaped ? 'escaped' : undefined;
      to = end !== -1 ? end : isEscaped ? i + 2 : to;
    } else if (char === '$' && hasMath) {
      const end = endOfMath(text, i);
      if (end !== -1) kind = 'math';
      to = end === -1 ? i + run(text, i) : end;
    } else if (char === '<') {
      const link = found(AUTOLINK, text, i);
      const tag = link || found(TAG, text, i);
      kind = link ? 'address' : tag ? 'tag' : undefined;
      to = i + (tag.length || 1);
    } else if (char === '[') {
      brackets++;
    } else if (char === ']' && brackets) {
      brackets--;
      const end = text[i + 1] === '(' ? endOfAddress(text, i + 1) : -1;
      if (end !== -1) spans.push({ kind: 'address', from: i + 1, to: end });
      if (end !== -1) to = end;
    }
    if (kind) spans.push({ kind, from: i, to });
    i = to;
  }
  return { spans };
}

export const COVER = '▒';

/**
 * The text with the spans covered up. It is as long as the text, so a place in one is the same place in the other, and
 * a rule can look for `*` and `[` without thinking of where those mean nothing.
 *
 *     say `a*b` and \* **bold   →   say ▒▒▒▒▒ and ▒▒ **bold
 */
export function cover(text: string, { spans, openCode }: Spans): string {
  let covered = '';
  let done = 0;
  for (const { from, to } of openCode ? [...spans, { from: openCode.at, to: text.length }] : spans) {
    covered += text.slice(done, from) + COVER.repeat(to - from);
    done = to;
  }
  return covered + text.slice(done);
}

/** How often the character at `at` stands there in a row. */
export function run(text: string, at: number): number {
  let end = at + 1;
  while (text[end] === text[at]) end++;
  return end - at;
}

function closingTicks(text: string, from: number, ticks: number): number {
  for (let i = text.indexOf('`', from); i !== -1; i = text.indexOf('`', i)) {
    const length = run(text, i);
    i += length;
    if (length === ticks) return i;
  }
  return -1;
}

/**
 * Where the formula ends that begins with the `$` at `at`, or -1 if that is no beginning. As Pandoc has it: something
 * follows that `$` at once, and the next `$` ends it, if something stands right before it and no digit follows. So
 * "$5 and $10" is money, and "$x^2$" is a formula.
 */
function endOfMath(text: string, at: number): number {
  if (text[at + 1] === '$') {
    const end = text.indexOf('$$', at + 2);
    return end === -1 ? -1 : end + 2;
  }
  const first = text[at + 1] ?? ' ';
  if (/\s/.test(first)) return -1;
  for (let i = at + 1; i < text.length; i++) {
    if (text[i] === '\\') i++;
    else if (text[i] === '$') return /\s/.test(text[i - 1]!) || /[\d$]/.test(text[i + 1] ?? '') ? -1 : i + 1;
    // (Behind a price there may be code, and that may have a `$` in it.)
    else if (text[i] === '`' && /\d/.test(first)) return -1;
  }
  return -1;
}

/** Brackets in an address come in pairs, and parsers go no deeper than this. */
const DEEPEST = 32;

/** Where `(address "title")` ends, or -1. */
function endOfAddress(text: string, at: number): number {
  let depth = 0;
  for (let i = at; i < text.length && text[i] !== '\n'; i++) {
    if (text[i] === '\\') i++;
    else if (text[i] === '(' && ++depth > DEEPEST) return -1;
    else if (text[i] === ')' && --depth === 0) return i + 1;
  }
  return -1;
}
