import type { ReactNode } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Katex } from '../src/katex/index.ts';
import { highlight } from '../src/prism/index.ts';
import { Markdown, StreamingMarkdown, type CodeBlockProps, type StreamingMarkdownProps } from '../src/react/index.ts';

const drawn = (text: string, props: Partial<StreamingMarkdownProps> = {}): string =>
  renderToStaticMarkup(<StreamingMarkdown text={text} {...props} />);

const written = (text: string, props: Partial<StreamingMarkdownProps> = {}): string =>
  drawn(text, { streaming: true, ...props });

describe('a text that is complete', () => {
  it('becomes the elements that its Markdown says', () => {
    const html = drawn('## Title\n\n**bold *both*** ~~gone~~ `code`\n\n1. one\n\n> quote\n\n| a |\n|---|\n| 1 |');
    for (const part of [
      '<h2>Title</h2>',
      '<strong>bold <em>both</em></strong>',
      '<del>gone</del>',
      '<code>code</code>',
    ])
      expect(html).toContain(part);
    for (const part of ['<ol>', '<blockquote>', '<table>', '<th>a</th>']) expect(html).toContain(part);
    expect(html).not.toMatch(/smd-fade|smd-caret|aria-busy/);
  });

  it('opens links in a tab of their own, and stays in the page for its footnotes', () => {
    expect(drawn('[a](https://example.org)')).toContain('target="_blank" rel="noopener noreferrer"');
    const notes = drawn('A claim.[^1]\n\n[^1]: The source.');
    expect(notes).toContain('The source.');
    expect(notes).not.toContain('target=');
  });

  it('gives the notes of two texts in one page different names', () => {
    const text = <Markdown text={'A claim.[^1]\n\n[^1]: The source.'} />;
    const html = renderToStaticMarkup(
      <>
        {text}
        {text}
      </>,
    );
    const names = [...html.matchAll(/id="([^"]*fn-1)"/g)].map(([, name]) => name);
    expect(new Set(names).size).toBe(2);
  });

  it('runs nothing that a model writes', () => {
    const html = drawn(
      '<script>alert(1)</script>\n\n<img src=x onerror=alert(1)> [a](javascript:alert(1)) ![b](vbscript:x)',
    );
    expect(html).not.toMatch(/<script|<img src="?x|javascript:|vbscript:/);
    expect(html).toContain('&lt;script&gt;');
    expect(drawn('$\\href{javascript:alert(1)}{x}$', { math: Katex })).not.toContain('href="javascript');
  });

  it('breaks a line at <br>, and shows all other HTML as it is written', () => {
    expect(drawn('one<br>two<BR/>**three**<br />')).toMatch(/<p>one<br\/>\s*two<br\/>\s*<strong>three<\/strong><br\/>/);
    expect(drawn('| a |\n|---|\n| one<br>two |')).toMatch(/<td>one<br\/>\s*two<\/td>/);
    expect(drawn('<br>\nnext **line**')).toContain('<strong>line</strong>');
    expect(drawn('<div>\n**in it**\n</div>')).toMatch(/<p>&lt;div&gt;\n<strong>in it<\/strong>\n&lt;\/div&gt;<\/p>/);
    expect(drawn('`<br>`')).toContain('<code>&lt;br&gt;</code>');
  });

  it('strikes with a single tilde only between white space', () => {
    for (const text of [
      '~5 km (~3 miles)',
      '3~5 days, 100~200 km',
      'PROGRA~1 and DOCUME~1',
      'both ~wrong~. and (~wrong~)',
    ])
      expect(drawn(text), text).toBe(`<div class="smd-root"><p>${text}</p></div>`);
    expect(drawn('this is ~wrong~ right')).toContain('is <del>wrong</del> right');
    expect(drawn('| ~cell~ |\n|---|')).toContain('<th><del>cell</del></th>');
  });
});

describe('a text that is being written', () => {
  it('has words that fade in, and a caret, at its end only', () => {
    const [first, second] = written('First.\n\nSecond **wor').split('</p>');
    expect(first).toBe('<div class="smd-root" data-streaming="true" aria-busy="true"><p>First.');
    expect(second).toContain(
      '<strong><span class="smd-fade">wor</span><i class="smd-caret" aria-hidden="true"></i></strong>',
    );
  });

  it('can do without either', () => {
    expect(written('Some words', { animate: false, caret: false })).toMatch(/<p>Some words<\/p>/);
  });

  it('shows a caret before the first word', () => {
    expect(written('')).toContain('<i class="smd-caret"');
    expect(written('', { caret: false })).not.toContain('smd-caret');
  });

  it('colours the lines of code that are complete, and types the last one', () => {
    const html = written('```py\nimport os\nprint(os', { highlight });
    expect(html).toContain('<span class="token keyword">import</span> os\n</code>');
    expect(html).toContain('<code class="smd-cb-tail"><span class="smd-fade">print(os</span>');
    expect(written('- a\n\n  ```\n  b\n  c')).toContain('<code class="smd-cb-tail"><span class="smd-fade">c</span>');
  });

  it('does not let the words of a long text fade in again when its first footnote comes', () => {
    const html = written('One.[^1]\n\nTwo.\n\n[^1]: The source');
    expect(html).toContain('<p>Two.</p>');
    expect(html).toContain('<span class="smd-fade">source</span>');
  });
});

describe('what is handed in', () => {
  it('draws formulas, and without it a dollar is a dollar', () => {
    expect(drawn('$x^2$')).toContain('<p>$x^2$</p>');
    expect(drawn('$x^2$ for $5', { math: Katex })).toMatch(/class="katex"[^]* for \$5<\/p>/);
    expect(drawn('\\[\nx\n\\]', { math: Katex })).toContain('class="katex-display"');
    expect(drawn('```math\nx\n```', { math: Katex })).toContain('class="katex-display"');
    const Own = ({ tex, isBlock }: { tex: string; isBlock: boolean }) => <b data-block={isBlock}>{tex}</b>;
    expect(drawn('\\(a_b\\)', { math: Own })).toContain('<p><b data-block="false">a_b</b></p>');
  });

  it('colours code, and what it does not know is shown plain', () => {
    expect(drawn('```ts\nlet a\n```')).toContain('<code class="language-ts">let a</code>');
    expect(drawn('```ts\nlet a\n```', { highlight })).toContain('<span class="token keyword">let</span>');
    expect(drawn('```nothing\na < b\n```', { highlight })).toContain('<code class="language-nothing">a &lt; b</code>');
    for (const name of ['py', 'c++', 'TypeScript', 'sh', 'dockerfile'])
      expect(highlight('x = 1', name), name).toBeDefined();
    for (const name of ['', 'constructor', 'extend']) expect(highlight('x', name), name).toBeUndefined();
  });

  it('puts own components in the place of others', () => {
    const Own = ({ code, language, streaming }: CodeBlockProps): ReactNode => (
      <figure data-open={streaming}>
        {language}: {code}
      </figure>
    );
    expect(drawn('```js\nx\n```', { codeBlock: Own })).toContain('<figure data-open="false">js: x</figure>');
    expect(drawn('[a](https://example.org)', { components: { a: ({ href }) => <q>{href}</q> } })).toContain(
      '<q>https://example.org</q>',
    );
    expect(drawn('![a cat](https://example.org/x.png)', { components: { img: ({ alt }) => <i>{alt}</i> } })).toContain(
      '<i>a cat</i>',
    );
  });

  it('says what the button of code says, and changes addresses', () => {
    expect(drawn('```\nx\n```', { labels: { copy: 'Kopieren', copied: 'Kopiert' } })).toContain('>Kopieren</button>');
    expect(drawn('[a](x)', { urlTransform: (url) => `/safe/${url}` })).toContain('href="/safe/x"');
  });

  it('can be drawn on a server', () => {
    expect(renderToString(<Markdown text="**Hi**" />)).toBe('<div class="smd-root"><p><strong>Hi</strong></p></div>');
  });
});
