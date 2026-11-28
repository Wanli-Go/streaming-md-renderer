# streaming-md-renderer

**Version 0.3.0**

Streaming-safe Markdown for LLM chat UIs, in React.

Pass the text received so far on every update. The renderer parses the **whole** text with a real CommonMark/GFM parser, so the result never depends on how a provider happens to chunk its stream. Finished blocks are memoised, and only the trailing block re-renders. While streaming, that block also gets:

- **tail repair** — half-received syntax (`**bol`, `[link](htt`, a lone `- `, a table header without its `|---|` row, an open `$$`) is closed or hidden instead of flashing raw markup;
- **word fade-in** — newly arrived words (CJK per character) fade in; words already on screen never replay their animation;
- **a streaming caret** at the end of the text;
- **live code blocks** — completed lines are Prism-highlighted, the line being typed fades in character group by character group.

Also included: GFM tables, task lists, strikethrough (`~~text~~`; a single `~` strikes only between whitespace, so `~5 … ~7` and `3~5` stay text) and footnotes, KaTeX math (`$…$`, `$$…$$`, and the `\(…\)` / `\[…\]` forms LLMs like to emit), Prism highlighting for ~40 languages, copy buttons with feedback, a sticky code header, and safe-by-default rendering (no raw HTML).

## Quick start

```tsx
import { StreamingMarkdown } from 'streaming-md-renderer';

function AssistantMessage({ text, done }: { text: string; done: boolean }) {
  return <StreamingMarkdown text={text} streaming={!done} />;
}
```

For finished content (history, notes):

```tsx
import { Markdown } from 'streaming-md-renderer';

<Markdown text={note} />;
```

For Markdown shown as it was typed — a user's own message, say — every character kept, the syntax included, and styled by what it is (headings, bold, italic, struck text, code highlighted in its language, a table's header): `MarkdownSource`. It reads the text as the renderer does, so what it styles is what would render: `2 * 3 * 4`, `snake_case` and a lone `$5` stay plain.

```tsx
import { MarkdownSource } from 'streaming-md-renderer';

<MarkdownSource text={question} className="my-size" />;
```

### Props

| prop | type | default | |
|---|---|---|---|
| `text` | `string` | — | Accumulated Markdown (not a delta). |
| `streaming` | `boolean` | `false` | More text is still arriving: enables tail repair, fade-in and caret. |
| `animate` | `boolean` | `true` | Fade in new words. Pass `false` for reduced motion (also honoured via `prefers-reduced-motion`). |
| `caret` | `boolean` | `streaming` | Show the streaming caret. |
| `locale` | `'en' \| 'zh'` | `'en'` | Code block button labels. |
| `className` | `string` | | Added to the `.smd-root` element. Font size is inherited, so a size class here sets the text size. |
| `onCopyCode` | `(code) => void` | | Called after a code block was copied. |

### Theming

Everything is scoped under `.smd-root`. Override any of these custom properties on `.smd-root` or an ancestor:

`--smd-fg --smd-heading --smd-muted --smd-border --smd-link --smd-accent --smd-inline-code-bg --smd-inline-code-fg --smd-cb-bg --smd-cb-header-bg --smd-table-stripe --smd-error --smd-fade-duration`

`MarkdownSource` is scoped under `.smd-source` and keeps the colour it is given; its headings and code take `--smd-source-heading` and `--smd-source-code`.

The defaults are dark-theme values written as `var()` fallbacks, so your values always win, whatever the cascade-layer order. The stylesheet sets every style the output relies on (list markers, image flow, code colours), so a CSS reset such as Tailwind's preflight doesn't change it, and nothing it ships styles elements outside the renderer. It is not in a cascade layer, so in a layered setup (Tailwind v4) its own declarations beat your utility classes: restyle through the custom properties, or plain CSS on `.smd-root` selectors.

### Lower-level helpers

```ts
import { splitBlocks, repairTail, normalizeMarkdown, isOpenFence, segmentText, highlight } from 'streaming-md-renderer';
```

- `normalizeMarkdown(md)` — `\(…\)`/`\[…\]` → remark-math syntax and currency escaping (`$5` stays text), outside code only; `currencySigns(text)` says where those `$` are.
- `splitBlocks(md)` — lossless split into top-level blocks (marked's lexer).
- `repairTail(block)` — make a half-received block render cleanly.
- `highlight(code, lang)` / `resolveLanguage(info)` — Prism with common aliases (`ts`, `py`, `sh`, `c++`, …). Put the HTML inside an element with class `smd-tokens` to get the code-block colours.

## Why 0.3 changed the pipeline

0.2 tokenised each *chunk* as it arrived. Its decisions depended on chunk boundaries, for example "a chunk containing `` ``` `` starts a fence", or "a chunk containing `-` at line start is a list marker". Feeding the same Markdown in different chunkings gave different output:

| chunking | what happened (0.2) |
|---|---|
| per line (many local servers) | headings and whole paragraphs vanished |
| per character | `##` rendered as h1, `**bold**` stayed literal, fences never detected |
| per word / 4 characters (OpenAI-like) | code language became `print("hi")` / `ytho`; inline-code styling leaked into the rest of the answer |

0.3 renders `f(accumulated text)`, so every chunking produces the same result. The test suite renders **every prefix** of a mixed document (Chinese text, nested emphasis, links, tables, math, code) and asserts that no raw syntax is ever visible.

## Compatibility

- `useStreamingMarkdown()` and `useStaticMarkdown()` keep their 0.2 signatures (`rendered`, `appendChunk`, `reset`, `getRawContent`, `isEmpty`), now backed by the new renderer.
- The 0.2 tokenizer and token renderers are still shipped, unchanged:
  - `streaming-md-renderer/parser` → `ContentProcessor`
  - `streaming-md-renderer/legacy` → everything 0.2 exported (`renderSimpleToken`, `useUnifiedCodeBlockManager`, …)
- `streaming-md-renderer/react` is an alias of the main entry.

## Development

```bash
npm install
npm test        # vitest: core helpers + streaming render tests
npm run build   # tsc → dist/
npm run demo    # chunking playground: 0.2 vs 0.3 side by side
```

Peer dependency: `react >= 18`.

## License

MIT
