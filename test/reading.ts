/** Reads Markdown with the parser that the components use, to see what a reader would see. */
import type { Nodes, Root, RootContent } from 'mdast';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { prepare } from '../src/core/index.ts';
import { SYNTAX } from '../src/react/syntax.ts';

const parser = unified().use(remarkParse).use(SYNTAX).use(remarkMath);

export const parse = (markdown: string): Root => parser.runSync(parser.parse(markdown)) as Root;

/** What a tree says, without where that stood. */
export const shapeOf = (tree: Root): RootContent[] =>
  JSON.parse(JSON.stringify(tree.children, (key, value: unknown) => (key === 'position' ? undefined : value)));

/** The words that are seen, with one sign for each formula, picture and line, and for code, if that is asked for. */
export function seenIn(node: Nodes, code?: string): string {
  if (node.type === 'math' || node.type === 'inlineMath') return '∑';
  if (node.type === 'image') return '▣';
  if (node.type === 'thematicBreak') return '―';
  if (code && (node.type === 'code' || node.type === 'inlineCode')) return code;
  if ('value' in node) return node.value;
  if (!('children' in node)) return '';
  const isLines = !['paragraph', 'heading', 'strong', 'emphasis', 'delete', 'link'].includes(node.type);
  return node.children.map((it) => seenIn(it, code)).join(isLines ? '\n' : '');
}

/** What is seen of a text that is still being written, or of one that is complete. */
export const seenSoFar = (text: string, streaming = true): string =>
  prepare(text, { streaming, math: true })
    .map(({ markdown }) => seenIn(parse(markdown)))
    .join('\n');
