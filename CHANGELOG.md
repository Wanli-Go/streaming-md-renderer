# Changes

## 0.3.1

- Marks work beside Chinese, Japanese and Korean: `**重点：**说明` is bold. For texts without such characters nothing changes.
- `<br>` breaks a line, also in the cell of a table. All other HTML is still shown as text, and what stands between its tags is always read as Markdown.
- While a text is written, `[the docs][a]` is left alone when the address of `a` is known already.
- An address that is explained in a list or a quote is known in the rest of the text, too.
- A page on which one can see how it works, a guide, and examples.

## 0.3.0

Written anew. 0.2 looked at each piece of a text as it came, and what it showed depended on where the pieces were cut: the same answer came out well from one model server, and without its headings from another. Now only the whole text so far counts.

- The main entry is a core without dependencies: `prepare(text, options)` makes a text that is still being written fit for any Markdown parser, and says what it changed.
- The React components are in `streaming-md-renderer/react`: `StreamingMarkdown`, `Markdown`, `MarkdownSource`, `CodeBlock`.
- Highlighting with Prism is in `streaming-md-renderer/prism`, formulas with KaTeX in `streaming-md-renderer/katex`. Both are only loaded if you use them, and you install `prismjs` and `katex` yourself.
- One stylesheet, `streaming-md-renderer/styles.css`, which you import yourself. Light and dark follow the `color-scheme` of the page.
- Tables, task lists, footnotes and struck words, as on GitHub.
- Gone: `ContentProcessor`, `useStreamingMarkdown`, `useStaticMarkdown`, `renderSimpleToken`, `useUnifiedCodeBlockManager`, `MathBlock`, and the entry `/parser`. Where you called `appendChunk(piece)`, keep the text yourself and give all of it to `StreamingMarkdown`.

## 0.2.1

April 2026. The first version that others could install.
