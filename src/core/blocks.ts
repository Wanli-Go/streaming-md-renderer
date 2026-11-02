import { Lexer } from 'marked';

/**
 * Split markdown into top-level blocks (paragraphs, lists, fences, tables …).
 *
 * During streaming only the last block changes, so rendering each block as its
 * own memoised component turns an O(n²) re-render into O(last block). This is
 * the same technique the Vercel AI SDK documents for "memoized markdown".
 *
 * marked's lexer is used purely as a fast, CommonMark-aware block splitter; the
 * actual rendering is done by react-markdown (remark/rehype).
 */
export function splitBlocks(markdown: string): string[] {
  if (!markdown) return [];
  let tokens: { type: string; raw: string }[];
  try {
    tokens = Lexer.lex(markdown, { gfm: true });
  } catch {
    return [markdown];
  }

  const blocks: string[] = [];
  for (const token of tokens) {
    if (token.type === 'space') {
      // Blank lines belong to the previous block so raw text stays lossless.
      if (blocks.length) blocks[blocks.length - 1] += token.raw;
      continue;
    }
    blocks.push(token.raw);
  }
  // References resolve across the whole document, so a document with link
  // reference definitions or footnotes stays one block. marked drops reference
  // definitions from the token stream but keeps footnote definitions as
  // paragraphs, hence two checks.
  const droppedDefinition = blocks.join('').length !== markdown.length && /^\s{0,3}\[[^\]]+\]:/m.test(markdown);
  const footnote = tokens.some((t) => t.type !== 'code' && /^ {0,3}\[\^[^\]\s]+\]:/m.test(t.raw));
  if (droppedDefinition || footnote) return [markdown];
  return blocks;
}

const FENCE_START = /^ {0,3}(`{3,}|~{3,})/;

/** True when `block` is a fenced code block whose closing fence has not arrived. */
export function isOpenFence(block: string): boolean {
  const open = FENCE_START.exec(block);
  if (!open) return false;
  const marker = open[1];
  const lines = block.replace(/\n+$/, '').split('\n');
  if (lines.length < 2) return true;
  const closing = new RegExp(`^ {0,3}${marker[0] === '`' ? '`' : '~'}{${marker.length},}\\s*$`);
  return !closing.test(lines[lines.length - 1]);
}
