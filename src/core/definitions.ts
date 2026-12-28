/**
 * `[label]: address` may stand anywhere, and gives an address to every `[text][label]` of the text. So a piece that is
 * read alone has to be told the definitions that it uses.
 */
const DEFINITION = /^ {0,3}\[([^\]\n]+)\]:[ \t]*\S.*$/gm;
const LABEL = /\[([^[\]\n]+)\]/g;
/** Footnotes are numbered through the whole text, and stand together at its end. */
const FOOTNOTE = /^(?: {0,3}|[ \t>]*)\[\^[^\]\s]+\]:/m;

const isCode = (block: string): boolean => /^ {0,3}(```|~~~)/.test(block);

export interface Definitions {
  /** The blocks cannot be read one by one. */
  isWhole: boolean;
  /** What to put before a block, so that its links are known. */
  for: (block: string) => string;
}

const NONE: Definitions = { isWhole: false, for: () => '' };

export function definitionsIn(blocks: readonly string[]): Definitions {
  const known = new Map<string, { block: string; line: string }>();
  for (const block of blocks) {
    if (!block.includes(']:') || isCode(block)) continue;
    if (FOOTNOTE.test(block)) return { ...NONE, isWhole: true };
    for (const [line, label] of block.matchAll(DEFINITION)) {
      const key = label!.toLowerCase();
      if (!known.has(key)) known.set(key, { block, line });
    }
  }
  if (!known.size) return NONE;
  const used = (block: string): string => {
    if (!block.includes('[') || isCode(block)) return '';
    const labels = new Set(Array.from(block.matchAll(LABEL), ([, label]) => label!.toLowerCase()));
    const lines = [...labels].flatMap((label) => known.get(label) ?? []).filter((it) => it.block !== block);
    return lines.length ? `${lines.map(({ line }) => line).join('\n')}\n\n` : '';
  };
  return { isWhole: false, for: used };
}
