import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MarkdownSource } from '../react/MarkdownSource';

const html = (text: string) => renderToStaticMarkup(<MarkdownSource text={text} />);
/** What shows: the markup's text, unescaped. */
const shown = (markup: string) =>
  markup
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&');
/** The classes of the span that holds exactly `piece`. */
const classOf = (markup: string, piece: string) => {
  const escaped = piece.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return new RegExp(`<span class="([^"]*)">${escaped.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</span>`).exec(markup)?.[1];
};

describe('MarkdownSource', () => {
  it('shows every character as typed', () => {
    for (const text of [
      '# Head ##\n\nSub\n===\n\n- [ ] task **b**\n- item\n\n  ```js\n  x\n  ```\n\n> quote *e*\n> more ~~d~~\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n    indented\n\n[l](u "t") <https://x.y> ![i](s) `c` $m$ \\* end',
      '😀👍🏽 **粗体** 中文\t*i*\r\n# 标题 😀\r\n\r\n- a\r\n\t- b *c*',
      '```html\n<script>alert("&")</script>\n```',
      'unclosed ```py\nprint(1)\n\n```py\nprint(2)',
      'a < b && c > d, "q" \'s\'',
      '',
      '\n\n  \n',
    ]) {
      expect(shown(html(text))).toBe(text);
    }
  });

  it('leaves plain words as they are', () => {
    expect(html('just words, 2 * 3 * 4, snake_case_name')).toBe('<div class="smd-source smd-tokens">just words, 2 * 3 * 4, snake_case_name</div>');
  });

  it('styles what a reply would render, the syntax kept', () => {
    const h = html('# Head ##\n\nSome **bold**, *it*, ~~gone~~ and `code`.');
    expect(classOf(h, '# ')).toBe('smd-src-heading smd-src-mark');
    expect(classOf(h, 'Head')).toBe('smd-src-heading');
    expect(classOf(h, ' ##')).toBe('smd-src-heading smd-src-mark');
    expect(classOf(h, '**bold**')).toBe('smd-src-strong');
    expect(classOf(h, '*it*')).toBe('smd-src-em');
    expect(classOf(h, '~~')).toBe('smd-src-del smd-src-mark');
    expect(classOf(h, 'gone')).toBe('smd-src-del');
    expect(classOf(h, '`code`')).toBe('smd-src-code');
    // Underlined headings, and a table's header row with its pipes as typed.
    expect(classOf(html('Sub\n==='), '\n===')).toBe('smd-src-heading smd-src-mark');
    const table = html('| a | b |\n|---|---|\n| 1 | 2 |');
    expect(classOf(table, 'a')).toBe('smd-src-heading');
    expect(classOf(table, '| ')).toBe('smd-src-heading smd-src-mark');
    expect(table).toContain('|---|---|\n| 1 | 2 |</div>');
  });

  it('highlights fenced code in its language, fences as typed', () => {
    const h = html('Look:\n\n```ts\nconst x = "<b>";\n```\n\n    indented');
    expect(h).toContain('<span class="smd-src-pre">```ts\n</span>');
    expect(h).toMatch(/<span class="smd-src-pre"><span class="token keyword">const<\/span>/);
    expect(h).not.toContain('<b>'); // escaped
    expect(h).toContain('<span class="smd-src-pre">```</span>');
    expect(classOf(h, '    indented')).toBe('smd-src-code');
  });

  it('reads tildes and dollars as a reply does', () => {
    // A single tilde strikes between whitespace only; a price is no math, so what is between two stays read.
    expect(html('~CNY 1,199 (~$179), 3~5')).not.toContain('smd-src');
    expect(classOf(html('this is ~wrong~ right'), 'wrong')).toBe('smd-src-del');
    expect(classOf(html('costs $5, **not** $10'), '**not**')).toBe('smd-src-strong');
    expect(html('$a*b*c$ is math')).not.toContain('smd-src-em');
  });
});
