import { LineReader } from './lines.ts';

/**
 * Cuts a text into pieces that a parser reads alone just as it would read them in the whole. While a text grows, only
 * its last piece changes, so only that has to be parsed and drawn again.
 *
 * A cut is made after a blank line, before a line that begins at the margin and cannot belong to anything before it.
 * Where that is not certain there is no cut: a piece that is too large costs a little time, and one that is too small
 * would be read wrongly. The pieces put together are the text.
 */
export function cutBlocks(text: string): string[] {
  const reader = new LineReader();
  const blocks: string[] = [];
  let begin = 0;
  let isAfterBlank = false;
  let hasWords = false;
  for (let from = 0; from < text.length;) {
    const end = text.indexOf('\n', from);
    const next = end === -1 ? text.length : end + 1;
    const line = reader.read(text.slice(from, end === -1 ? next : end), from);
    const isFree = !line.isBlank && !line.isInside && !line.isIndented && !line.isNextItem;
    if (hasWords && isAfterBlank && isFree) {
      blocks.push(text.slice(begin, from));
      begin = from;
    }
    isAfterBlank = line.isBlank;
    hasWords ||= !isAfterBlank;
    from = next;
  }
  if (begin < text.length) blocks.push(text.slice(begin));
  return blocks;
}
