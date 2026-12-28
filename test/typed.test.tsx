import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { highlight } from '../src/prism/index.ts';
import { MarkdownSource } from '../src/react/index.ts';
import { randomFrom, SEEDS, textByChance } from './chance.ts';

const drawn = (text: string) => renderToStaticMarkup(<MarkdownSource text={text} highlight={highlight} math />);
/** What is seen: without elements, and with the characters that HTML writes otherwise. */
const seen = (html: string) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&');
/** The classes of the element whose text is just that. */
const classOf = (html: string, text: string) =>
  new RegExp(`<span class="([^"]*)">${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</span>`).exec(html)?.[1];

describe('Markdown as it was typed', () => {
  it('keeps every character, by chance', () => {
    for (const seed of SEEDS) {
      const text = textByChance(randomFrom(seed));
      expect(seen(drawn(text)), `seed ${seed}`).toBe(text);
    }
    for (const text of ['', '\n\n  \n', '# 标题 😀\r\n\r\n- a\r\n\t- b *c*', '~~~~\nx\n~~~', '```'])
      expect(seen(drawn(text))).toBe(text);
  });

  it('leaves plain words as they are', () => {
    for (const text of ['just 2 * 3 * 4, snake_case_name', '~5 km (~3 miles), 3~5', '$a*b*c$ and \\(a*b*c\\)'])
      expect(drawn(text)).toBe(`<div class="smd-source smd-tokens">${text}</div>`);
  });

  it('styles what would be drawn, with its marks', () => {
    const html = drawn('# Head ##\n\nSome **bold**, *it*, ~~gone~~ and `code`.');
    expect(classOf(html, '# ')?.split(' ').sort()).toEqual(['smd-src-heading', 'smd-src-mark']);
    expect(classOf(html, 'Head')).toBe('smd-src-heading');
    expect(classOf(html, '**bold**')).toBe('smd-src-strong');
    expect(classOf(html, '*it*')).toBe('smd-src-em');
    expect(classOf(html, 'gone')).toBe('smd-src-del');
    expect(classOf(html, '`code`')).toBe('smd-src-code');
    expect(classOf(drawn('| a | b |\n|---|---|\n| 1 | 2 |'), 'a')).toBe('smd-src-heading');
  });

  it('knows marks beside Chinese, and leaves <br> as it is', () => {
    expect(classOf(drawn('**重点：**说明'), '**重点：**')).toBe('smd-src-strong');
    expect(seen(drawn('a<br>b'))).toBe('a<br>b');
  });

  it('colours code between its fences', () => {
    const html = drawn('Look:\n\n```ts\nconst x = "<b>";\n```\n\n    indented');
    expect(classOf(html, '```ts\n')).toBe('smd-src-pre');
    expect(html).toMatch(/<span class="smd-src-pre"><span class="token keyword">const<\/span>/);
    expect(html).not.toContain('<b>');
    expect(classOf(html, '    indented') ?? classOf(html, 'indented')).toBe('smd-src-code');
  });

  it('is not misled by a price', () => {
    expect(classOf(drawn('costs $5, **not** $10'), '**not**')).toBe('smd-src-strong');
  });
});
