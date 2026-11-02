import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { StreamingMarkdown } from '../react/StreamingMarkdown';

const CORPUS = `## 闭包 Closures

A closure is a function that **remembers its *lexical* scope**, even when ~~called~~ invoked elsewhere.
See [MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures) for details.

- First item with \`inline code\`
- Second item
  - nested **bold** item
1. ordered
2. list

> 引用：闭包让函数“记住”它被创建时的环境。

\`\`\`js
function counter() {
  let n = 0;
  return () => ++n;
}
\`\`\`

| Name | Value |
|------|-------|
| a    | **1** |
| b    | \`2\`   |

The area is \\(\\pi r^2\\) and

\\[
E = mc^2
\\]

Done — 完成。
`;

/** Visible prose text: tags stripped, code blocks and KaTeX removed. */
function visibleProse(html: string): string {
  return html
    .replace(/<pre[\s\S]*?<\/pre>/g, '')
    .replace(/<span class="katex[\s\S]*?<\/span><\/span><\/span>/g, '')
    .replace(/<math[\s\S]*?<\/math>/g, '')
    .replace(/<annotation[\s\S]*?<\/annotation>/g, '')
    .replace(/<code>[\s\S]*?<\/code>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'");
}

const render = (text: string, streaming: boolean) =>
  renderToStaticMarkup(<StreamingMarkdown text={text} streaming={streaming} />);

describe('StreamingMarkdown', () => {
  it('renders the complete document with real elements', () => {
    const html = render(CORPUS, false);
    expect(html).toContain('<h2>');
    expect(html).toContain('<strong>remembers its <em>lexical</em> scope</strong>');
    expect(html).toContain('<del>called</del>');
    expect(html).toContain('href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('<ol>');
    expect(html).toContain('<blockquote>');
    expect(html).toContain('class="smd-cb"');
    expect(html).toContain('token keyword');
    expect(html).toContain('<table>');
    expect(html).toContain('class="katex"');
    expect(html).toContain('katex-display');
    expect(html).not.toContain('smd-fade');
    expect(html).not.toContain('smd-caret');
  });

  it('never leaks raw markdown syntax at any streaming prefix', () => {
    const leaks: string[] = [];
    for (let i = 1; i <= CORPUS.length; i++) {
      const prefix = CORPUS.slice(0, i);
      let html: string;
      try {
        html = render(prefix, true);
      } catch (e) {
        throw new Error(`render threw at prefix ${i}: ${JSON.stringify(prefix.slice(-40))}\n${e}`);
      }
      const text = visibleProse(html);
      for (const bad of ['**', '~~', '](', '```', '$$', '\\(', '\\[', '| Name', '|---']) {
        if (text.includes(bad)) leaks.push(`prefix ${i} (${JSON.stringify(prefix.slice(-25))}) shows ${JSON.stringify(bad)}`);
      }
    }
    expect(leaks.slice(0, 10)).toEqual([]);
  });

  it('streams with fade spans and caret only in the trailing block', () => {
    const html = render('First para.\n\nSecond **para', true);
    const [first, second] = html.split('</p>');
    expect(first).not.toContain('smd-fade');
    expect(second).toContain('<strong><span class="smd-fade">para</span><i class="smd-caret"');
  });

  it('shows the live line of an open code fence as a typed tail', () => {
    const html = render('```py\nimport os\nprint(os.ge', true);
    expect(html).toContain('data-streaming="true"');
    expect(html).toContain('class="smd-cb-tail"');
    expect(html).toMatch(/smd-cb-tail[^]*print\(os\.ge/);
    expect(html).toContain('token keyword');
  });

  it('respects animate={false}', () => {
    const html = renderToStaticMarkup(<StreamingMarkdown text="Hello **wor" streaming animate={false} />);
    expect(html).not.toContain('smd-fade');
    expect(html).toContain('<strong>wor<i class="smd-caret"');
  });

  it('renders footnotes with in-page links and per-document ids', () => {
    const doc = <StreamingMarkdown text={'A claim.[^1]\n\nMore.\n\n[^1]: The source.'} />;
    const html = renderToStaticMarkup(doc);
    expect(html).toContain('data-footnote-ref');
    expect(html).toContain('The source.');
    expect(html).not.toMatch(/href="#[^"]*"[^>]*target=/);
    const two = renderToStaticMarkup(<>{doc}{doc}</>);
    const ids = [...two.matchAll(/id="([^"]*fn-1)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(2);
  });

  it('renders currency as text, not math', () => {
    const html = render('It costs $5 and $10 today.', false);
    expect(html).not.toContain('katex');
    expect(visibleProse(html)).toContain('$5 and $10');
  });
});
