import type { Nodes } from 'mdast';
import { describe, expect, it } from 'vitest';
import { cutBlocks, prepare } from '../src/core/index.ts';
import { randomFrom, SEEDS, textByChance, textWithNotes } from './chance.ts';
import { parse, shapeOf } from './reading.ts';

describe('cutting a text into blocks', () => {
  it('cuts between paragraphs, lists, code and tables', () => {
    const blocks = [
      '# Title\n\n',
      'Words\nand more.\n\n',
      '- a\n- b\n\n',
      '```js\nx\n```\n\n',
      '| a |\n|---|\n\n',
      'end',
    ];
    expect(cutBlocks(blocks.join(''))).toEqual(blocks);
  });

  it.each([
    ['blank lines in code', '```\na\n\nb\n```'],
    ['blank lines in a list', '- a\n\n- b\n\n  more of b\n\n      code in b'],
    ['numbers that go on', '1. a\n\n2. b\n\n3. c'],
    ['code in a list', '1. a\n\n   ```js\n   x\n\n   y\n   ```\n\n2. b'],
    ['code by indentation', '    a\n\n    b'],
    ['a comment in HTML', '<!-- a\n\nb -->'],
    ['a fence in a longer fence', '````md\n```js\n\n```\n\n````'],
  ])('leaves together: %s', (_, text) => {
    expect(cutBlocks(text)).toEqual([text]);
  });

  it('ends a list where words begin at the margin, also in code that was never closed there', () => {
    expect(cutBlocks('- a\n\n  ```\n  x\n\nafter')).toEqual(['- a\n\n  ```\n  x\n\n', 'after']);
  });

  it('tells a block the addresses that it uses, and only those', () => {
    const [first, second] = prepare(
      'See [the docs][a].\n\nAnd [B].\n\n[a]: https://example.org/a\n[b]: https://example.org/b\n',
    );
    expect(first!.markdown).toBe('[a]: https://example.org/a\n\nSee [the docs][a].\n\n');
    expect(second!.markdown).toBe('[b]: https://example.org/b\n\nAnd [B].\n\n');
  });

  it('knows a label by its name, however it is written, and not in the middle of a paragraph', () => {
    const [use] = prepare('[a][The  Docs]\n\n[one]: https://example.org/1\n[the docs]: https://example.org/2');
    expect(use!.markdown).toBe('[the docs]: https://example.org/2\n\n[a][The  Docs]\n\n');
    expect(prepare('[a]\n\nwords\n[a]: https://example.org')[0]!.changes).toEqual([]);
  });

  it('keeps a text with footnotes whole, as they are numbered through it', () => {
    const text = 'A claim.[^1]\n\nMore.\n\n[^1]: The source.\n';
    expect(prepare(text)).toHaveLength(1);
    expect(prepare('```\n[^1]: code\n```\n\nafter')).toHaveLength(2);
  });

  it('reads the blocks one by one as the parser reads the whole, by chance', () => {
    for (const seed of SEEDS) {
      for (const text of [textByChance(randomFrom(seed)), textWithNotes(randomFrom(seed))]) {
        const blocks = prepare(text, { math: true });
        expect(blocks.map(({ source }) => source).join(''), `seed ${seed}`).toBe(text);
        const alone = blocks.flatMap(({ markdown }) => shapeOf(parse(markdown)));
        const whole = shapeOf(parse(blocks.map(({ markdown }) => markdown).join('')));
        expect(alone.filter(isSeen), `seed ${seed}`).toEqual(whole.filter(isSeen));
      }
    }
  });
});

/** (What says where a link leads is not seen, and a block may have been told it once more.) */
const isSeen = (node: Nodes): boolean => node.type !== 'definition';
