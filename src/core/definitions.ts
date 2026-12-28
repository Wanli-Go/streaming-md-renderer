import { readLines } from './lines.ts';

/**
 * `[label]: address` may stand anywhere, and gives an address to every `[text][label]` of the text. So a block that is
 * read alone has to be told the definitions that it uses.
 */
const DEFINITION = /^\[((?:\\.|[^[\]\\])+)\]:\s*\S/;
/** Where a label may be used. */
const LABEL = /\[((?:\\.|[^[\]\\])+)\]/g;

export interface Definitions {
  /** There are footnotes. They are numbered through the whole text and stand at its end, so it cannot be cut. */
  isWhole: boolean;
  /** What to put before a block, so that its links are known. */
  for: (block: string) => string;
}

const NONE: Definitions = { isWhole: false, for: () => '' };

/** Labels that differ only in white space, or in large and small letters, are the same. */
const nameOf = (label: string): string => label.trim().replace(/\s+/g, ' ').toLowerCase();

export function definitionsIn(blocks: readonly string[]): Definitions {
  const known = new Map<string, { block: string; line: string }>();
  for (const block of blocks) {
    for (const line of block.includes(']:') ? definitionLines(block) : []) {
      const label = DEFINITION.exec(line)![1]!;
      if (label.startsWith('^')) return { ...NONE, isWhole: true };
      if (!known.has(nameOf(label))) known.set(nameOf(label), { block, line });
    }
  }
  if (!known.size) return NONE;
  const used = (block: string): string => {
    const labels = new Set(Array.from(block.matchAll(LABEL), ([, label]) => nameOf(label!)));
    const lines = [...labels].flatMap((label) => known.get(label) ?? []).filter((it) => it.block !== block);
    return lines.length ? `${lines.map(({ line }) => line).join('\n')}\n\n` : '';
  };
  return { isWhole: false, for: used };
}

/** (In the middle of a paragraph, `[label]:` is only words. But one definition may follow another.) */
function definitionLines(block: string): string[] {
  const found: string[] = [];
  let isAfterOne = false;
  for (const { kind, words, to, goesOn } of readLines(block).lines) {
    const line = block.slice(words, to);
    isAfterOne = kind === 'text' && (!goesOn || isAfterOne) && DEFINITION.test(line);
    if (isAfterOne) found.push(line);
  }
  return found;
}
