import type { Draft } from './change.ts';
import { leavesOf } from './leaves.ts';
import { readLines, type Line } from './lines.ts';
import { cover, COVER, spansIn } from './spans.ts';

/**
 * Models write formulas as LaTeX has them, `\(x\)` and `\[x\]`, and Markdown parsers know `$x$` and `$$x$$`. And they
 * write prices, which a parser takes for formulas: "$5 or $10". So the first are written with dollars, and a dollar
 * that is money gets a backslash.
 */
export function writeMath(draft: Draft): void {
  if (!/\$|\\[([]/.test(draft.text)) return;
  const { lines } = readLines(draft.text, true);
  // (From the last to the first, so that no change moves what is still to be looked at.)
  for (const leaf of leavesOf(lines).reverse()) {
    const text = draft.text.slice(leaf.from, leaf.to);
    const spans = spansIn(text, true);
    const math = spans.spans.filter(({ kind }) => kind === 'math');
    const places = [...math, ...moneyIn(cover(text, spans)).map((from) => ({ from, to: from }))];
    for (const { from, to } of places.sort((a, b) => b.from - a.from)) {
      if (from === to) draft.change('money', leaf.from + from, leaf.from + from, '\\');
      else writeFormula(draft, leaf.from + from, leaf.from + to, lines);
    }
  }
}

/** Where a `$` begins no formula. */
const moneyIn = (covered: string): number[] =>
  [...covered.matchAll(/\$+/g)].filter(([dollars]) => dollars.length === 1).map(({ index }) => index);

/** A formula that has its lines to itself stands in the middle, and parsers want its `$$` on lines of their own. */
function writeFormula(draft: Draft, from: number, to: number, lines: readonly Line[]): void {
  const written = draft.text.slice(from, to);
  if (/^\$[^$]/.test(written)) return;
  const formula = written.slice(2, -2);
  if (written.startsWith('\\(')) return draft.change('math-notation', from, to, `$${formula.trim()}$`);
  const first = lines.findLast((line) => line.from <= from)!;
  const last = lines.findLast((line) => line.from <= to)!;
  const isFirst = first.words === from;
  const hasLines = formula.includes('\n');
  if (draft.text.slice(to, last.to).trim() || !(isFirst || hasLines)) {
    const line = formula.trim().replace(/\s*\n[\s>]*/g, ' ');
    return draft.change('math-notation', from, to, written.startsWith('$$') && !hasLines ? written : `$$${line}$$`);
  }
  if (isFirst && written.startsWith('$$') && /^[ \t]*\n[^]*\n[ \t>]*$/.test(formula)) return;
  // (What stands before the first line stands before the others: a quote mark, or room for the marker of a list.)
  const margin = `\n${draft.text.slice(first.from, first.words).replace(/[^>\s]/g, ' ')}`;
  const body = formula.replace(/^[\s>]*\n[ \t>]*|^\s+/, '').replace(/\n[ \t>]*$|\s+$/, '');
  draft.change('math-notation', from, to, `${isFirst ? '' : margin}$$${margin}${body}${margin}$$`);
}

/** The text with its formulas and prices covered: as long as before, and with no `$` that a parser could stumble over. */
export function coverMath(text: string): string {
  if (!/\$|\\[([]/.test(text)) return text;
  let covered = text;
  for (const { from, to } of leavesOf(readLines(text, true).lines)) {
    const { spans, openCode } = spansIn(text.slice(from, to), true);
    const math = spans.filter(({ kind }) => kind === 'math');
    const words = cover(text.slice(from, to), { spans: math });
    const end = openCode ? openCode.at : words.length;
    covered =
      covered.slice(0, from) + words.slice(0, end).replaceAll('$', COVER) + words.slice(end) + covered.slice(to);
  }
  return covered;
}
