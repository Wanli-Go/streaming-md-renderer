import { describe, expect, it } from 'vitest';
import { applyChanges, prepare } from '../src/core/index.ts';

/** What the end of a text becomes while it is being written. */
const shown = (text: string): string =>
  prepare(text, { streaming: true, math: true })
    .map(({ markdown }) => markdown)
    .join('');

const rulesFor = (text: string) =>
  prepare(text, { streaming: true, math: true }).flatMap(({ changes }) => changes.map(({ rule }) => rule));

describe('the end of a text that is being written', () => {
  it.each([
    ['bold', 'Some **bol', 'Some **bol**'],
    ['bold in which something else is open', 'a **b *c', 'a **b *c***'],
    ['bold and italic', '***both', '***both***'],
    ['struck words', '~~gone', '~~gone~~'],
    ['white space stays outside', '**bold ', '**bold** '],
    ['only the item that is being written', '- a *b\n- c **d', '- a *b\n- c **d**'],
    ['only the cell that is being written', '| a |\n|---|\n| *b | **c', '| a |\n|---|\n| *b | **c**'],
  ])('closes %s', (_, text, expected) => {
    expect(shown(text)).toBe(expected);
  });

  it.each([
    ['code', 'use `a**b', 'use `a**b`'],
    ['code with two backticks, of which one has come', 'use ``x`', 'use ``x``'],
    ['code in bold', '**use `x', '**use `x`**'],
  ])('closes %s', (_, text, expected) => {
    expect(shown(text)).toBe(expected);
  });

  it.each([
    ['marks that have only just come', 'dangling **', 'dangling'],
    ['half of the marks that end something', '**bold*', '**bold**'],
    ['a bullet', 'words\n- ', 'words\n'],
    ['a number', 'words\n1.', 'words\n'],
    ['the marks of a heading', '##', ''],
    ['the box of a task', '- [ ] a\n- [x', '- [ ] a\n'],
    ['a bullet behind which only marks have come', '- a\n- **', '- a\n'],
    ['the beginning of a fence', 'words\n``', 'words\n'],
    ['the half of a fence that ends code', '```js\nx\n``', '```js\nx'],
    ['the address of a link', 'see [the docs](https://exa', 'see the docs'],
    ['the bracket of a link', 'see [the do', 'see the do'],
    ['a link of which the address may follow', 'see [the docs]', 'see the docs'],
    ['a link to which brackets belong', 'see [a](https://example.org/w_(x)', 'see a'],
    ['the label of an address', 'See [a].\n\n[a]:', 'See [a].\n\n'],
    ['the label of a note', 'So.[^1]\n\n[^1]', 'So.[^1]\n\n'],
    ['half of a line break', '| a |\n|---|\n| one<br', '| a |\n|---|\n| one'],
    ['half of a line break with a slash', 'one<br /', 'one'],
    ['a picture', 'see ![a cat](https://exa', 'see '],
    ['the head of a table', 'So:\n| a | b |', 'So:\n'],
    ['the head of a table with half a line below it', '| a | b |\n|---', ''],
    ['a formula', 'It is \\(\\pi r', 'It is '],
    ['a formula between dollars', 'It is $x^2 +', 'It is '],
    ['a formula on lines of its own', 'So:\n\\[\na = b\n- c', 'So:\n'],
    ['a formula in a fence', '```math\nx^2\n', ''],
  ])('hides %s', (_, text, expected) => {
    expect(shown(text)).toBe(expected);
  });

  it.each([
    '**done** and 2 * 3',
    '* item one',
    'snake_case_name',
    'an \\*asterisk',
    '`**` is bold',
    'about ~5 km',
    'see [the docs][a]',
    'a <b title="*">c</b> <i',
    '```js\nconst a = "**"',
    '```js\nconst a = [`',
    '- a\n  - b\n\n    ```py\n    x = a ** b * c',
    '| a | b |\n|---|---|',
    'see [the docs](https://example.org/a_b)',
    '---',
  ])('leaves alone: %s', (text) => {
    expect(shown(text)).toBe(text);
  });

  it('shows a price, and words that only begin like a formula', () => {
    expect(shown('It costs $5')).toBe('It costs \\$5');
    expect(shown('In $HOME there')).toBe('In \\$HOME there');
    expect(shown('Give $A more time to come')).toBe('Give \\$A more time to come');
  });

  it('does nothing before the end, and nothing to a text that is complete', () => {
    expect(shown('open **here\n\nand *here')).toBe('open **here\n\nand *here*');
    const [block] = prepare('| a | b |\n\n');
    expect(block).toMatchObject({ markdown: '| a | b |\n\n', changes: [], isOpenCode: false });
  });

  it('says what it did, so that it can be done again', () => {
    const [block] = prepare('see **[docs](htt', { streaming: true });
    expect(block!.changes).toEqual([
      { rule: 'open-link', at: 11, cut: '](htt', put: '' },
      { rule: 'open-link', at: 6, cut: '[', put: '' },
      { rule: 'open-emphasis', at: 10, cut: '', put: '**' },
    ]);
    expect(applyChanges(block!.source, block!.changes)).toBe('see **docs**');
  });

  it('knows whether the text ends in code', () => {
    const isOpen = (text: string) => prepare(text, { streaming: true }).at(-1)!.isOpenCode;
    expect(isOpen('```')).toBe(true);
    expect(isOpen('- a\n\n  ~~~js\n  x')).toBe(true);
    expect(isOpen('```js\nx\n```')).toBe(false);
    expect(isOpen('~~~~\nx\n~~~\n')).toBe(true);
    expect(isOpen('```one line```')).toBe(false);
  });

  it('has nothing to do where marks end what they began', () => {
    expect(rulesFor('all **bold**')).toEqual([]);
    expect(rulesFor('all ***bold***')).toEqual([]);
    expect(rulesFor('all `code`')).toEqual([]);
  });
});
