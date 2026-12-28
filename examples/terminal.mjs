/**
 * An answer in a terminal, without React, a browser, or a parser: `node examples/terminal.mjs`
 *
 * Blocks that are complete are written once. The last one is written over with every piece.
 */
import { stripVTControlCharacters, styleText } from 'node:util';
import { prepare } from 'streaming-md-renderer';
import { answer } from './answer.mjs';

/** The little Markdown that a terminal can show. It may be so simple because nothing in the text is ever half. */
const styled = (markdown) =>
  markdown
    .replace(/^#+ (.*)$/gm, (_, words) => styleText(['bold', 'underline'], words))
    .replace(/^```.*\n([^]*?)(\n```)?\s*$/g, (_, code) => styleText('cyan', code.replace(/^/gm, '  ')))
    .replace(/\*\*(.+?)\*\*/g, (_, words) => styleText('bold', words))
    .replace(/\*(.+?)\*/g, (_, words) => styleText('italic', words))
    .replace(/`(.+?)`/g, (_, code) => styleText('yellow', code))
    .replace(/\[(.+?)\]\((.+?)\)/g, (_, words, url) => `${styleText('underline', words)} (${url})`)
    .trimEnd();

const { stdout } = process;
const rowsOf = (text) =>
  text.split('\n').reduce((rows, line) => {
    const width = stripVTControlCharacters(line).length;
    return rows + Math.max(1, Math.ceil(width / (stdout.columns || 80)));
  }, 0);

let written = 0; // blocks that are complete, and on the screen
let rows = 0; // that the last block takes up

function show(text, streaming) {
  if (rows) stdout.write(`\x1b[${rows}A\x1b[J`);
  const blocks = prepare(text, { streaming }).map(({ markdown }) => styled(markdown));
  const last = streaming ? blocks.pop() : undefined;
  for (; written < blocks.length; written++) stdout.write(`${blocks[written]}\n\n`);
  if (last) stdout.write(`${last}\n`);
  rows = last ? rowsOf(last) : 0;
}

let text = '';
for await (const piece of answer()) {
  text += piece;
  // (Into a file goes only what is complete.)
  if (stdout.isTTY) show(text, true);
}
show(text, false);
