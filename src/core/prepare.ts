import { cutBlocks } from './blocks.ts';
import { Draft, type Change } from './change.ts';
import { definitionsIn } from './definitions.ts';
import { writeMath } from './notation.ts';
import { repair } from './repair/index.ts';

export interface PrepareOptions {
  /** More of the text is still to come, so its end is made fit to be shown. */
  streaming?: boolean;
  /** `$x$`, `$$x$$`, `\(x\)` and `\[x\]` are formulas, and will be written with dollars. */
  math?: boolean;
}

export interface Block {
  /** As it was written. The sources of all blocks put together are the text. */
  source: string;
  /** What to give to a Markdown parser. */
  markdown: string;
  /** What was done to the source to get there, one after the other. */
  changes: Change[];
  /** It ends in a code block that is still being written. */
  isOpenCode: boolean;
}

/**
 * The text so far, in blocks that can be given to any Markdown parser one by one. It goes by nothing but the text: how
 * that has come, in which pieces and how fast, makes no difference.
 */
export function prepare(text: string, { streaming = false, math = false }: PrepareOptions = {}): Block[] {
  const cut = cutBlocks(text);
  const definitions = definitionsIn(cut);
  const sources = definitions.isWhole ? [text] : cut;
  return sources.map((source, i) => {
    const draft = new Draft(source);
    const isLast = streaming && i === sources.length - 1;
    const { isOpenCode } = isLast ? repair(draft, math) : { isOpenCode: false };
    if (math) writeMath(draft);
    draft.change('definition', 0, 0, definitions.for(source));
    return { source, markdown: draft.text, changes: draft.changes, isOpenCode };
  });
}
