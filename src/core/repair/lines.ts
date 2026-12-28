import type { Draft } from '../change.ts';
import type { Line } from '../lines.ts';

/**
 * Code that is still open can be shown, but not the first backticks of the fence that ends it. Code of the language
 * `math` is a formula, and hidden like any other until it is complete. True: there is nothing left of the code.
 */
export function hideHalfFence(draft: Draft, lines: readonly Line[], mathFrom: number): boolean {
  if (mathFrom >= 0 && /^[`~]+[ \t]*math\s/.test(draft.text.slice(mathFrom))) {
    draft.change('open-math', mathFrom, draft.text.length);
    return true;
  }
  const { from, words } = lines[lines.length - 1]!;
  const isHalf = lines.length > 1 && /^(`+|~+)$/.test(draft.text.slice(words));
  if (isHalf) draft.change('half-fence', from - 1, draft.text.length);
  return false;
}

/** `- [`, `- [x]`: a task, until its words come. */
const TASK = /^\[[ xX]?\]?\s*$/;
const LONE = /^(?:#{1,6}|[-+=|]|--|\d{1,9}[.)]?|\[\^[^\]]+\]:?|\[[^\]^]+\]:)?\s*$/;
/** A line across the page, or the beginning of `***both***`. With the line break it is the first. */
const STARS = /^[*_]+[ \t]*$/;

/**
 * A line on which only a marker stands: `-`, `1.`, `##`, `>`, or the `[label]:` of an address or a note. It would
 * show as an empty bullet, or as the character, and turn into something else with the next word. (A `-` below a line
 * would make that a heading.)
 */
export function hideLoneMarker(draft: Draft, lines: readonly Line[]): boolean {
  const end = draft.text.trimEnd().length;
  const line = lines.findLast(({ from }) => from < end);
  if (!line) return false;
  const words = draft.text.slice(line.words);
  const isLone = line.kind === 'break' ? STARS.test(words) : LONE.test(words) || (line.opens && TASK.test(words));
  if (isLone) draft.change('lone-marker', line.from, draft.text.length);
  return isLone;
}

/**
 * The first row of a table. That it is one is only known when the line below it has come, with a `---` for each cell.
 * Until then the row would stand there with its bars.
 */
export function hideTableHead(draft: Draft, lines: readonly Line[]): boolean {
  let first = lines.length;
  while (lines[first - 1]?.kind === 'row') first--;
  const [head, below] = lines.slice(first);
  if (!head || lines.length - first > 2) return false;
  const cells = (line: Line) =>
    draft.text
      .slice(line.words, line.to)
      .split(/(?<!\\)\|/)
      .filter((it) => it.trim());
  if (below) {
    const marks = cells(below);
    const isRuled = marks.every((it) => /^\s*:?-+:?\s*$/.test(it));
    if (!isRuled && !/^[\s:|-]*$/.test(marks.join('|'))) return false; // (Two lines with bars, and no table.)
    if (isRuled && marks.length >= cells(head).length) return false;
  }
  draft.change('table-head', head.from, draft.text.length);
  return true;
}
