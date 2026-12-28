import { expect, it } from 'vitest';
import { applyChanges, prepare } from '../src/core/index.ts';
import { randomFrom, SEEDS, textByChance } from './chance.ts';
import { seenIn, seenSoFar, parse } from './reading.ts';

const withoutSpace = (text: string): string => text.replace(/\s+/g, '');

/**
 * What this library is for, in one rule: whatever has come of a text, what is seen of it is a beginning of what will be
 * seen in the end. So no mark is ever shown that turns into something else, nothing jumps, and nothing goes away again.
 */
it('shows of every beginning of a text a beginning of what will be seen, by chance', () => {
  for (const seed of SEEDS) {
    const text = textByChance(randomFrom(seed));
    const whole = withoutSpace(seenSoFar(`${text}\n\nThe end.`));
    let before = 0;
    for (let end = 1; end <= text.length; end++) {
      const beginning = text.slice(0, end);
      const seen = withoutSpace(seenSoFar(beginning));
      const where = `seed ${seed}, ${end} characters: …${JSON.stringify(beginning.slice(-40))}`;
      if (!whole.startsWith(seen)) expect(`${where} shows ${seen.slice(-40)}`).toBe('a beginning of the whole');
      if (seen.length < before) expect(`${where} shows less than before`).toBe('more');
      before = seen.length;
    }
  }
});

it('shows no marks of a text that is complete, by chance', () => {
  for (const seed of SEEDS) {
    const blocks = prepare(textByChance(randomFrom(seed)), { math: true });
    for (const { source, markdown, changes } of blocks) {
      expect(applyChanges(source, changes)).toBe(markdown);
      const words = seenIn(parse(markdown), '⌘');
      expect(words, `seed ${seed}`).not.toMatch(/\*\*|~~|\]\(|\$\$|\\[([]/);
    }
  }
});
