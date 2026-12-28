/** The core with a parser of your own, and no framework. */
import markdownit from 'markdown-it';
import { prepare } from 'streaming-md-renderer';
import { textFrom } from './reading.ts';

const md = markdownit();
const place = document.querySelector('#place')!;
const drawn: string[] = [];

/** Draws only what has changed. That is mostly the last block. */
function show(text: string, streaming: boolean): void {
  const blocks = prepare(text, { streaming });
  blocks.forEach(({ markdown }, i) => {
    if (drawn[i] === markdown) return;
    const block = place.children[i] ?? place.appendChild(document.createElement('div'));
    // (markdown-it shows HTML as text by default. With a parser that does not, it has to be made safe here.)
    block.innerHTML = md.render(markdown);
    drawn[i] = markdown;
  });
  while (place.children.length > blocks.length) place.lastElementChild!.remove();
  drawn.length = blocks.length;
}

let whole = '';
for await (const text of textFrom('/answer')) show((whole = text), true);
show(whole, false);
