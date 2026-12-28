import type { Root, RootContent } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

const parser = unified().use(remarkParse).use(remarkGfm);
const space = { type: 'text', value: ' ' } as const;

/**
 * Each piece is read alone, and what comes out is put behind what is there. Words go on in the paragraph before, if no
 * blank line is between them, and the spaces at the ends of pieces are kept: so the pieces have every chance.
 */
export function readPieceByPiece(pieces: readonly string[]): Root {
  const children: RootContent[] = [];
  let isNew = true;
  for (const piece of pieces) {
    for (const node of parser.parse(piece).children) {
      const last = children[children.length - 1];
      if (node.type === 'paragraph' && last?.type === 'paragraph' && !isNew)
        last.children.push(...(/^\s/.test(piece) ? [space] : []), ...node.children);
      else children.push(node);
      isNew = false;
    }
    const end = children[children.length - 1];
    if (/\S[ \n]$/.test(piece) && end?.type === 'paragraph') end.children.push(space);
    if (/\n\s*\n/.test(piece) || /^\n$/.test(piece)) isNew = true;
  }
  return { type: 'root', children };
}
