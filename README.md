# streaming-md-renderer

Shows a language model's Markdown while it is still being written.

A model sends its answer a few characters at a time, and most of the time what has come so far is not proper Markdown yet. If you give it to a Markdown parser as it is, readers see the marks before they see what the marks mean:

| What has come so far         | A Markdown parser shows     | This library shows                       |
| ---------------------------- | --------------------------- | ---------------------------------------- |
| `Some **bol`                 | Some \*\*bol                | Some **bol**                             |
| `See [the docs](https://exa` | See \[the docs](https://exa | See the docs                             |
| `\| Name \| Value \|`        | \| Name \| Value \|         | nothing, until it is known to be a table |
| `The area is \(\pi r`        | The area is (\pi r          | The area is                              |
| `It costs $5 or $10`         | a formula, "5 or"           | It costs $5 or $10                       |

The rule behind it: **what is shown of a text is always a beginning of what will be shown in the end.** No mark appears and then turns into something else, and nothing that a reader has seen goes away again. The tests check this for every beginning of texts made by chance. ([Where it does not hold](#what-it-cannot-do).)

**[Try it](https://wanli-go.github.io/streaming-md-renderer/)**: stop a text of your own at any character, and see what was done to it, and why.

![A text that has been stopped in the head of a table. A parser alone shows its bars, this library nothing yet, and below stands why.](https://raw.githubusercontent.com/Wanli-Go/streaming-md-renderer/main/docs/page.png)

There are two parts, and you can use the first one alone:

- **The core** is one function, `prepare(text, options)`. It has no dependencies and knows nothing of React or a browser. It cuts the text into blocks and makes each of them fit for any Markdown parser. 5 KB gzipped.
- **React components** on top of it, drawn by [react-markdown](https://github.com/remarkjs/react-markdown): words fade in, blocks that are complete are not drawn again, code has a copy button.

## With React

```sh
npm install streaming-md-renderer
```

```tsx
import { StreamingMarkdown } from 'streaming-md-renderer/react';
import 'streaming-md-renderer/styles.css';

function Answer({ text, isWriting }: { text: string; isWriting: boolean }) {
  return <StreamingMarkdown text={text} streaming={isWriting} />;
}
```

`text` is the whole text so far, not only the new piece. It makes no difference in which pieces it came. For a text that is complete there is `<Markdown text={text} />`, which is the same without `streaming`.

### Code in colours, and formulas

Neither is loaded unless you ask for it, because both are large. Install what you need (`npm install prismjs katex`), and hand it in:

```tsx
import { StreamingMarkdown } from 'streaming-md-renderer/react';
import { highlight } from 'streaming-md-renderer/prism'; // about forty languages
import { Katex } from 'streaming-md-renderer/katex';
import 'streaming-md-renderer/styles.css';
import 'katex/dist/katex.min.css';

<StreamingMarkdown text={text} streaming={isWriting} highlight={highlight} math={Katex} />;
```

Both can be replaced by your own. `highlight` is a function, `(code, language) => html | undefined`. `math` is a component that is given `tex` and `isBlock`. With `math`, formulas may be written as `$x$`, `$$x$$`, `\(x\)` or `\[x\]`, and prices such as `$5` stay prices. Without it, a dollar is just a dollar.

### Props

|                                  |                                           |                                                                                                              |
| -------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `text`                           | `string`                                  | The Markdown: all of it, every time.                                                                         |
| `streaming`                      | `boolean`                                 | More is still to come.                                                                                       |
| `animate`                        | `boolean`                                 | New words fade in. On by default; never for readers whose system asks for less motion.                       |
| `caret`                          | `boolean`                                 | A dot stands at the end while more is to come. On by default.                                                |
| `highlight`                      | `(code, language) => string \| undefined` | Makes the HTML of code in its colours. It is put into the page as it is, so it has to escape the code.       |
| `math`                           | component                                 | Draws formulas.                                                                                              |
| `codeBlock`                      | component                                 | Takes the place of the code block. It is given `code`, `language`, `streaming` and so on (`CodeBlockProps`). |
| `components`                     | `{ a, img, h1, … }`                       | Your own components for other elements, as in react-markdown.                                                |
| `urlTransform`                   | `(url, key, node) => string`              | What becomes of each address, as in react-markdown. By default, unsafe ones are removed.                     |
| `remarkPlugins`, `rehypePlugins` |                                           | More plugins, as in react-markdown.                                                                          |
| `labels`                         | `{ copy, copied }`                        | What the button of a code block says. English by default.                                                    |
| `onCopyCode`                     | `(code) => void`                          | Code was copied with that button.                                                                            |
| `className`                      | `string`                                  | Added to the element around the text.                                                                        |

Define components and plugins outside of your own component. If they are new objects every time, everything is drawn again with every word.

### Which Markdown

That of GitHub: tables, task lists, struck words, footnotes, addresses that become links by themselves. Three things are otherwise, because of what models write:

- `**重点：**说明` is bold. By the rules of CommonMark it is not, since they go by the spaces around words, and Chinese, Japanese and Korean have none.
- `<br>` breaks a line. In the cell of a table there is no other way to do that. All other HTML is shown as it is written.
- One `~` strikes text only between spaces. GitHub would strike most of "~5 km (~3 miles)".

### What somebody has typed

`<MarkdownSource text={question} />` shows Markdown the way it was typed, with every character still there, and styles it by what it means: headings and bold words are bold, code has its colours. It is meant for the reader's own messages in a chat. It takes `highlight`, too, and `math` as a yes or no.

### The look

One stylesheet, without Tailwind or anything else that has to be set up. Text size and font are those of the surroundings. The colours follow the [`color-scheme`](https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme) of the page, so `:root { color-scheme: light dark }` follows the reader's system, and `color-scheme: dark` on an element makes everything in it dark.

To change something, set a custom property on any element around the text:

```css
.my-chat {
  --smd-link: tomato;
  --smd-cb-bg: #101418;
  --smd-fade-duration: 0.2s;
}
```

They are all listed at the top of [`styles.css`](https://github.com/Wanli-Go/streaming-md-renderer/blob/main/src/styles.css). It needs browsers from May 2024 or later (`light-dark()`).

## Without React

```ts
import { prepare } from 'streaming-md-renderer';

const blocks = prepare('Some **bol', { streaming: true });
// [{ source: 'Some **bol',
//    markdown: 'Some **bol**',
//    changes: [{ rule: 'open-emphasis', at: 10, cut: '', put: '**' }],
//    isOpenCode: false }]
```

Give the `markdown` of each block to whatever parser you use, in a browser, in a terminal, or in a test. With [markdown-it](https://github.com/markdown-it/markdown-it), for example:

```ts
const md = markdownit();
element.innerHTML = prepare(text, { streaming: true })
  .map(({ markdown }) => md.render(markdown))
  .join('');
```

That draws all of it with every piece. [An example](https://github.com/Wanli-Go/streaming-md-renderer/blob/main/examples/plain.ts) shows how to draw only what has changed.

- **`streaming`**: more is to come, so the end of the text is made fit to be shown.
- **`math`**: formulas are written the way parsers expect them, `$x$` and `$$x$$`, and a dollar that is money gets a backslash.
- The `source` of all blocks put together is the text. A block that is not the last one no longer changes, so you can keep what you have made of it. (There is one exception: when the first footnote comes, the whole text becomes one block, since footnotes are numbered through it.)
- `changes` says what was done to the source, and `applyChanges(source, changes)` does it again.

Also there: `cutBlocks(text)` does only the cutting, and `wordsIn(text)` splits a text into what should appear as one: words, or single characters in Chinese, Japanese and Korean.

## What a model may write

What a model writes can be the work of somebody else: a page that it has read, for instance.

- **HTML** is shown as text and never becomes part of the page, but for `<br>`.
- **Links** with `javascript:` and other unsafe addresses lose their address. All others open a new tab, which cannot reach your page.
- **Pictures are loaded from wherever the text says, as soon as they are drawn.** An address can carry data out of a chat (`![](https://example.org/?q=…)`). If your model reads things that you do not trust, do not load them by themselves: `components={{ img: ({ alt }) => <em>{alt}</em> }}`.

## For screen readers

Headings, lists, tables and code are the elements that they should be, and formulas come with MathML. While a text is being written, the element around it is marked with `aria-busy`, so a live region (`role="log"`) can wait for the end. The caret is hidden from them.

## When to use something else

- **[streamdown](https://github.com/vercel/streamdown)** by Vercel is what most people use for this in React, and it can do more: diagrams with Mermaid, downloads of tables, HTML that is cleaned instead of shown. It expects Tailwind and the design tokens of shadcn/ui. If you have those, take it.
- **[remend](https://www.npmjs.com/package/remend)** is the part of streamdown that completes the Markdown, as a function from string to string. Compared with it, the core here also cuts the text into blocks, tells formulas from prices, and says what it changed.
- **[markstream](https://github.com/Simon-He95/markstream-vue)** is made for Vue first, and for very long documents, of which it only draws what is on the screen.
- **[Comark](https://comark.dev)**, if the model should place your own components in the text.
- **[react-markdown](https://github.com/remarkjs/react-markdown)**, if your texts are complete when you get them.

Take this one if you want a small core for a parser that you already have, a look that needs one CSS file, or code that you can read in an afternoon.

## What it cannot do

- `[the docs][1]` shows its brackets until the address `[1]: https://…` has come, and that is often the end of the text. Until then nobody can know that it is a link. It is the same with a footnote, `[^1]`.
- A mark that is never closed, as in `a *b`, is taken for an open one until its paragraph is complete. Then it is shown again.
- One `~` may mean "about" or begin struck words. It is shown as it is until a second one ends them.
- A selection stays where it is in blocks that are complete. In the paragraph that is being written it can be lost at the moment when that is finished.
- With a parser of your own, `**重点：**说明` is what that parser makes of it, and by CommonMark it is not bold. markdown-it has [a plugin](https://github.com/tats-u/markdown-cjk-friendly) for that.
- Every update goes through the whole text to find the blocks. That is quick (below a millisecond for 50 KB on a computer of 2026), but it does grow with the text.

## How it works, and working on it

[How it works](https://github.com/Wanli-Go/streaming-md-renderer/blob/main/docs/HOW-IT-WORKS.md) goes through the ideas in the order in which you would need them to write such a thing yourself. [The examples](https://github.com/Wanli-Go/streaming-md-renderer/tree/main/examples) run: an answer in a terminal, on a page without a framework, and in a small chat with React.

```sh
npm install
npm run check        # types, form, build, tests, and the page
npm test             # SEED=1 TEXTS=1000 npm test: more texts by chance
npm run page         # builds the page for trying it into site/
```

`src/core` is the core, one idea in each file. `src/react` has the components, `src/prism` and `src/katex` what can be handed to them, and `page` the page. See also [CONTRIBUTING.md](https://github.com/Wanli-Go/streaming-md-renderer/blob/main/CONTRIBUTING.md).

## License

MIT
