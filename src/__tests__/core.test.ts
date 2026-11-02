import { describe, expect, it } from 'vitest';
import { splitBlocks, isOpenFence } from '../core/blocks';
import { normalizeMarkdown, escapeCurrency } from '../core/normalize';
import { repairTail } from '../core/repair';
import { splitByCode } from '../core/scan';
import { segmentText } from '../react/rehypeStreaming';

describe('splitByCode', () => {
  it('is lossless and separates fences and inline code', () => {
    const md = 'a `x` b\n```js\nconst a = `t`;\n```\nafter ``y ` z``';
    const segs = splitByCode(md);
    expect(segs.map((s) => s.value).join('')).toBe(md);
    expect(segs.filter((s) => s.kind === 'fence')).toHaveLength(1);
    expect(segs.filter((s) => s.kind === 'code').map((s) => s.value)).toEqual(['`x`', '``y ` z``']);
  });

  it('keeps an unclosed fence as one fence segment', () => {
    const segs = splitByCode('hi\n```py\nprint(1)');
    expect(segs.at(-1)).toEqual({ kind: 'fence', value: '```py\nprint(1)' });
  });
});

describe('normalizeMarkdown', () => {
  it('converts \\( \\) and \\[ \\] outside code only', () => {
    expect(normalizeMarkdown('Area \\(\\pi r^2\\).')).toBe('Area $\\pi r^2$.');
    expect(normalizeMarkdown('\\[\nE = mc^2\n\\]')).toBe('$$\nE = mc^2\n$$');
    expect(normalizeMarkdown('see \\[x\\] here')).toBe('see $$x$$ here');
    expect(normalizeMarkdown('`\\(x\\)`')).toBe('`\\(x\\)`');
    expect(normalizeMarkdown('```\n\\[x\\]\n```')).toBe('```\n\\[x\\]\n```');
  });

  it('turns single-line $$…$$ into a display block', () => {
    expect(normalizeMarkdown('$$ a^2 + b^2 $$')).toBe('$$\na^2 + b^2\n$$');
  });

  it('escapes currency but not math (Pandoc dollar rule)', () => {
    expect(escapeCurrency('costs $5 and $10.50, ok')).toBe('costs \\$5 and \\$10.50, ok');
    expect(escapeCurrency('price: $1,200')).toBe('price: \\$1,200');
    expect(escapeCurrency('售价$5，折扣价$3。')).toBe('售价\\$5，折扣价\\$3。');
    expect(escapeCurrency('$x^2$ and $2x$')).toBe('$x^2$ and $2x$');
    expect(escapeCurrency('Compute $2 + 3 = 5$ and $x^2$.')).toBe('Compute $2 + 3 = 5$ and $x^2$.');
    expect(escapeCurrency('already \\$5 and $$a$$')).toBe('already \\$5 and $$a$$');
    expect(escapeCurrency('streaming $x^2 +')).toBe('streaming \\$x^2 +');
  });
});

describe('splitBlocks', () => {
  const doc = '# T\n\npara **b**\n\n- a\n- b\n\n```js\nx\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nend';

  it('is lossless', () => {
    expect(splitBlocks(doc).join('')).toBe(doc);
  });

  it('keeps a fence with blank lines inside as one block', () => {
    const blocks = splitBlocks('```\na\n\nb\n```\n\nafter');
    expect(blocks[0]).toBe('```\na\n\nb\n```\n\n');
    expect(blocks).toHaveLength(2);
  });

  it('keeps a document with footnotes in one block', () => {
    const doc = 'A claim.[^1]\n\nMore.\n\n[^1]: The source.\n';
    expect(splitBlocks(doc)).toEqual([doc]);
    expect(splitBlocks('```\n[^1]: code\n```\n\nafter')).toHaveLength(2);
  });

  it('detects open fences', () => {
    expect(isOpenFence('```js\nconst a')).toBe(true);
    expect(isOpenFence('```')).toBe(true);
    expect(isOpenFence('```js\nconst a\n```')).toBe(false);
    expect(isOpenFence('~~~~\nx\n~~~~\n\n')).toBe(false);
    expect(isOpenFence('plain')).toBe(false);
  });
});

describe('repairTail', () => {
  it('closes open emphasis innermost-first', () => {
    expect(repairTail('Some **bold')).toBe('Some **bold**');
    expect(repairTail('a **b *c')).toBe('a **b *c***');
    expect(repairTail('~~gone')).toBe('~~gone~~');
    expect(repairTail('***both')).toBe('***both***');
  });

  it('leaves balanced or non-emphasis asterisks alone', () => {
    expect(repairTail('**done** and 2 * 3')).toBe('**done** and 2 * 3');
    expect(repairTail('* item one')).toBe('* item one');
    expect(repairTail('snake_case_name')).toBe('snake_case_name');
    expect(repairTail('dangling ** ')).toBe('dangling  '); // just-typed marker hidden
  });

  it('closes open inline code without touching emphasis inside it', () => {
    expect(repairTail('use `a**b')).toBe('use `a**b`');
    expect(repairTail('use ``x')).toBe('use ``x``');
  });

  it('hides half-typed markers, links and tables', () => {
    expect(repairTail('para\n- ').trim()).toBe('para');
    expect(repairTail('##')).toBe('');
    expect(repairTail('see [docs](https://exa')).toBe('see docs');
    expect(repairTail('see [doc')).toBe('see doc');
    expect(repairTail('![alt](http://x')).toBe('');
    expect(repairTail('| a | b |')).toBe('');
    expect(repairTail('| a | b |\n|---')).toBe('');
    expect(repairTail('| a | b |\n|---|---|')).toBe('| a | b |\n|---|---|');
  });

  it('hides unclosed display math and keeps trailing whitespace placement', () => {
    expect(repairTail('Formula:\n$$\nx^2 +')).toBe('Formula:');
    expect(repairTail('**bold\n\n')).toBe('**bold**\n\n');
  });

  it('never touches an open code fence', () => {
    expect(repairTail('```js\nconst a = "**"')).toBe('```js\nconst a = "**"');
  });
});

describe('segmentText', () => {
  it('splits latin by word and CJK by character', () => {
    expect(segmentText('Hello 世界, ok')).toEqual(['Hello', ' ', '世', '界', ',', ' ', 'ok']);
  });
});
