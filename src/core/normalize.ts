import { mapProse } from './scan';

/**
 * Normalise LLM math output to remark-math syntax, outside of code only.
 *
 *   \( x \)                → $x$          (inline)
 *   \[ x \]  on own line   → $$\nx\n$$    (display)
 *   \[ x \]  mid-sentence  → $$x$$        (inline, as remark-math renders it)
 *   $$ x $$  on own line   → $$\nx\n$$    (display — remark-math would treat a
 *                                          single-line $$…$$ as inline)
 *
 * Currency like "$5" or "$1,200.50" is escaped first so that two prices in one
 * paragraph are not mistaken for an inline formula.
 */
export function normalizeMarkdown(markdown: string): string {
  return mapProse(markdown, (text) => {
    let out = escapeCurrency(text);
    out = out.replace(/^([ \t]*)\\\[([\s\S]*?)\\\][ \t]*$/gm, (_m, indent: string, body: string) =>
      `${indent}$$\n${indent}${body.trim()}\n${indent}$$`,
    );
    out = out.replace(/\\\[([\s\S]*?)\\\]/g, (_m, body: string) => `$$${body.trim()}$$`);
    out = out.replace(/\\\(([\s\S]*?)\\\)/g, (_m, body: string) => `$${body.trim()}$`);
    out = out.replace(/^([ \t]*)\$\$([^\n$][^\n]*?)\$\$[ \t]*$/gm, (_m, indent: string, body: string) =>
      `${indent}$$\n${indent}${body.trim()}\n${indent}$$`,
    );
    return out;
  });
}

/**
 * Escape `$` signs that cannot start inline math, using Pandoc's rule: an
 * opening `$` must be followed by a non-space, and its closing `$` must be
 * preceded by a non-space and not followed by a digit. So `$5 and $10` and
 * `售价$5，折扣价$3` stay text while `$2 + 3 = 5$` and `$x^2$` stay math.
 * `$$…$$` is left alone.
 */
export function escapeCurrency(text: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\\') {
      out += text.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (ch !== '$') {
      out += ch;
      i++;
      continue;
    }
    if (text[i + 1] === '$') {
      out += '$$';
      i += 2;
      continue;
    }
    const close = findCloser(text, i);
    if (close === -1) {
      out += '\\$';
      i++;
    } else {
      out += text.slice(i, close + 1);
      i = close + 1;
    }
  }
  return out;
}

function findCloser(text: string, open: number): number {
  if (!text[open + 1] || /\s/.test(text[open + 1])) return -1;
  for (let j = open + 1; j < text.length; j++) {
    const c = text[j];
    if (c === '\\') {
      j++;
      continue;
    }
    if (c === '\n' && text[j + 1] === '\n') return -1; // math never spans paragraphs
    if (c !== '$') continue;
    if (text[j + 1] === '$') {
      j++;
      continue;
    }
    if (!/\s/.test(text[j - 1]) && !/\d/.test(text[j + 1] ?? '')) return j;
  }
  return -1;
}
