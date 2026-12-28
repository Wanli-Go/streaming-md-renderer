import type { Code, Nodes, Parents } from 'mdast';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { coverMath } from '../core/notation.ts';
import { SYNTAX } from './syntax.ts';

/** A stretch of a text, and how it is shown: by a class, or as code of a language. */
export interface Style {
  from: number;
  to: number;
  name?: 'heading' | 'strong' | 'em' | 'del' | 'code' | 'pre' | 'mark';
  language?: string;
}

/** A piece of a text, and all styles that are over it. */
export interface Piece {
  from: number;
  text: string;
  styles: Style[];
}

const parser = unified().use(remarkParse).use(SYNTAX);

/** What is seen of each kind of node, and whether the marks around its words are told apart from them. */
const SHOWN: Partial<Record<Nodes['type'], { name: Style['name']; hasMarks?: boolean }>> = {
  heading: { name: 'heading', hasMarks: true },
  strong: { name: 'strong' },
  emphasis: { name: 'em' },
  delete: { name: 'del', hasMarks: true },
  inlineCode: { name: 'code' },
};

/**
 * How Markdown is styled where it is shown as it was typed, with all its marks. It is read as it would be if it were
 * drawn, so nothing is bold here that would not be bold there: "2 * 3 * 4" has no emphasis, and "$5" no formula.
 */
export function stylesOf(text: string, hasMath: boolean): Style[] {
  const styles: Style[] = [];
  const add = (node: Nodes, style: Omit<Style, 'from' | 'to'>) => styles.push({ ...placeOf(node), ...style });
  const visit = (node: Nodes) => {
    const shown = SHOWN[node.type];
    if (shown) add(node, { name: shown.name });
    if (shown?.hasMarks) styles.push(...marksOf(node as Parents));
    if (node.type === 'code') styles.push(...codeStyles(node, text));
    if (node.type === 'table') {
      const head = node.children[0]!;
      add(head, { name: 'heading' });
      styles.push(...head.children.flatMap(marksOf));
    }
    if ('children' in node) node.children.forEach(visit);
  };
  visit(parser.parse(hasMath ? coverMath(text) : text));
  return styles;
}

const placeOf = ({ position }: Nodes) => ({ from: position!.start.offset!, to: position!.end.offset! });

/** What of a node its children leave: "# ", "~~", the bars of a cell. */
function marksOf(node: Parents): Style[] {
  const { from, to } = placeOf(node);
  const ends = [from, ...node.children.flatMap((child) => Object.values(placeOf(child))), to];
  const marks: Style[] = [];
  for (let i = 0; i < ends.length; i += 2)
    if (ends[i + 1]! > ends[i]!) marks.push({ from: ends[i]!, to: ends[i + 1]!, name: 'mark' });
  return marks;
}

/** Fences as they were typed, and the code between them in its colours. */
function codeStyles(node: Code, text: string): Style[] {
  const { from, to } = placeOf(node);
  const source = text.slice(from, to);
  const fence = /^(`{3,}|~{3,})/.exec(source)?.[0];
  if (!fence) return [{ from, to, name: 'code' }]; // (It is code by its indentation.)
  const begin = source.indexOf('\n') + 1;
  const last = source.lastIndexOf('\n') + 1;
  const isClosed =
    last > 1 && last >= begin && new RegExp(`^\\s*${fence[0]}{${fence.length},}\\s*$`).test(source.slice(last));
  const end = isClosed ? last : source.length;
  const code = begin && end > begin ? [{ from: from + begin, to: from + end, language: node.lang ?? '' }] : [];
  return [{ from, to, name: 'pre' }, ...code];
}

/** The text, cut wherever a style begins or ends. */
export function piecesOf(text: string, styles: readonly Style[]): Piece[] {
  const cuts = [...new Set([0, text.length, ...styles.flatMap(({ from, to }) => [from, to])])].sort((a, b) => a - b);
  const waiting = [...styles].sort((a, b) => b.from - a.from);
  let over: Style[] = [];
  return cuts.slice(0, -1).map((from, i) => {
    over = over.filter(({ to }) => to > from);
    while (waiting.length && waiting[waiting.length - 1]!.from <= from) over.push(waiting.pop()!);
    over = over.filter(({ to }) => to > from);
    return { from, text: text.slice(from, cuts[i + 1]), styles: over };
  });
}
