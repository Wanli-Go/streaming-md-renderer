// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Katex } from '../src/katex/index.ts';
import { highlight } from '../src/prism/index.ts';
import { Markdown, StreamingMarkdown, type StreamingMarkdownProps } from '../src/react/index.ts';
import { piecesOf, randomFrom, SEEDS, textByChance, textWithNotes } from './chance.ts';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let place: HTMLElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  place = document.body.appendChild(document.createElement('main'));
  root = createRoot(place);
});
afterEach(() => {
  act(() => root.unmount());
  place.remove();
});

const TOOLS = { highlight, math: Katex };
const show = (text: string, props: Partial<StreamingMarkdownProps> = {}) =>
  act(() => root.render(<StreamingMarkdown text={text} streaming {...props} />));

/** What is on the page, but for the order of attributes, and the names that every text has for itself. */
const page = (): string =>
  place.innerHTML.replace(/smd_r_\w+_-/g, '').replace(/<\w+((?: [\w-]+="[^"]*")+)/g, (tag, all: string) =>
    tag.replace(
      all,
      all
        .match(/ [\w-]+="[^"]*"/g)!
        .sort()
        .join(''),
    ),
  );

describe('a text that grows on the page', () => {
  it('comes to the same whatever pieces it comes in, by chance', () => {
    for (const seed of SEEDS) {
      const random = randomFrom(seed);
      const text = (seed % 2 ? textByChance : textWithNotes)(random);
      let soFar = '';
      for (const piece of piecesOf(random, text)) show((soFar += piece), TOOLS);
      show(text, { ...TOOLS, streaming: false });
      const grown = page();
      act(() => root.render(<Markdown key="new" text={text} {...TOOLS} />));
      expect(grown, `seed ${seed}`).toBe(page());
    }
  });

  it('leaves what is complete alone, so that nothing is drawn twice and a selection stays', () => {
    show('One *paragraph*.\n\n```js\nlet a;\n```\n\nThe la');
    const [first, code] = [place.querySelector('p')!, place.querySelector('pre')!];
    const words = first.firstChild;
    show('One *paragraph*.\n\n```js\nlet a;\n```\n\nThe last one.\n\n- and a list');
    expect(place.querySelector('p')).toBe(first);
    expect(first.firstChild).toBe(words);
    expect(place.querySelector('pre')).toBe(code);
  });

  it('lets a word fade in once: it stays the same element while more words come', () => {
    const words = () => [...place.querySelectorAll('.smd-fade')];
    show('The first **two wor');
    const before = words();
    expect(before.map((it) => it.textContent)).toEqual(['The', 'first', 'two', 'wor']);
    show('The first **two words** and');
    expect(words().slice(0, 4)).toEqual(before);
    expect(before[3]!.textContent).toBe('words');
    expect(words()).toHaveLength(5);
  });

  it('lets the words of each new line of code fade in', () => {
    const word = () => place.querySelector('.smd-cb-tail .smd-fade');
    show('```\nab');
    const first = word();
    show('```\nabc');
    expect(word()).toBe(first);
    show('```\nabc\nd');
    expect(word()).not.toBe(first);
  });

  it('does not draw all of it again for labels or components that say the same', () => {
    const Link = vi.fn(() => <b>link</b>);
    const props = () => ({ labels: { copy: 'a', copied: 'b' }, components: { a: Link } });
    show('[a](https://example.org)\n\nNext', props());
    show('[a](https://example.org)\n\nNext one', props());
    expect(Link).toHaveBeenCalledOnce();
  });

  it('copies code, and says so', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const onCopyCode = vi.fn();
    show('```js\nlet a;\n```', { onCopyCode, streaming: false });
    const button = place.querySelector('button')!;
    await act(async () => button.click());
    expect(writeText).toHaveBeenCalledWith('let a;');
    expect(onCopyCode).toHaveBeenCalledWith('let a;');
    expect(button.textContent).toBe('Copied');
    vi.unstubAllGlobals();
  });
});
