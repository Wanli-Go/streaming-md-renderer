import { describe, expect, it } from 'vitest';
import { applyChanges, prepare } from '../src/core/index.ts';

const written = (text: string): string =>
  prepare(text, { math: true })
    .map(({ markdown }) => markdown)
    .join('');

describe('how formulas and prices are written', () => {
  it.each([
    ['in a sentence', 'Area \\(\\pi r^2\\).', 'Area $\\pi r^2$.'],
    ['on its own lines', '\\[\nE = mc^2\n\\]', '$$\nE = mc^2\n$$'],
    ['on one line', '\\[ x \\]', '$$\nx\n$$'],
    ['with dollars on one line', '$$ a^2 $$', '$$\na^2\n$$'],
    ['in the middle of a line', 'see \\[x\\] here', 'see $$x$$ here'],
    ['in a list', '1. so:\n   \\[\n   x\n   \\]', '1. so:\n   $$\n   x\n   $$'],
    ['right behind a bullet', '- \\[ x \\]', '- $$\n  x\n  $$'],
    ['in a quote', '> \\[\n> x\n> \\]', '> $$\n> x\n> $$'],
    ['with lines that look like a list', '\\[\na\n- b\n+ c\n\\]', '$$\na\n- b\n+ c\n$$'],
    ['that begins behind words', 'So $$\nx\n$$', 'So \n$$\nx\n$$'],
  ])('a formula %s', (_, text, expected) => {
    expect(written(text)).toBe(expected);
  });

  it.each([
    ['costs $5 and $10.50, ok', 'costs \\$5 and \\$10.50, ok'],
    ['售价$5，折扣价$3。', '售价\\$5，折扣价\\$3。'],
    ['$5 for $x^2$', '\\$5 for $x^2$'],
    ['$x^2$ and $2x$', '$x^2$ and $2x$'],
    ['$2 + 3 = 5$', '$2 + 3 = 5$'],
    ['already \\$5 and $$a$$', 'already \\$5 and $$a$$'],
    ['| $5 | $6 |\n|---|---|', '| \\$5 | \\$6 |\n|---|---|'],
  ])('tells money from formulas: %s', (text, expected) => {
    expect(written(text)).toBe(expected);
  });

  it.each(['`\\(x\\)` and `$5`', '```\n\\[x\\] $5\n```', '- a\n\n      $5 \\(x\\)', '    $HOME'])(
    'leaves code alone: %s',
    (text) => {
      expect(written(text)).toBe(text);
    },
  );

  it('does nothing of it where nobody has asked for formulas', () => {
    expect(prepare('\\(x\\) for $5')[0]).toMatchObject({ markdown: '\\(x\\) for $5', changes: [] });
  });

  it('says what it did', () => {
    const [block] = prepare('$5 for \\(x\\) or \\[ y \\]', { math: true });
    expect(block!.changes.map(({ rule }) => rule)).toEqual(['math-notation', 'math-notation', 'money']);
    expect(applyChanges(block!.source, block!.changes)).toBe(block!.markdown);
  });
});
