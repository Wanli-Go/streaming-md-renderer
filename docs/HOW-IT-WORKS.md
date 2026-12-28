# How it works

This is for somebody who wants to write such a thing, or to change this one. It goes through the ideas in the order in which you would need them, and names the file that has each. There is also [a page](https://wanli-go.github.io/streaming-md-renderer/) on which you can see all of it at work.

- [What one wants](#what-one-wants)
- [Read the whole text, each time](#read-the-whole-text-each-time)
- [Cut it into blocks](#cut-it-into-blocks)
- [Find the end](#find-the-end)
- [Cover what is not Markdown](#cover-what-is-not-markdown)
- [Hide or close](#hide-or-close)
- [What marks can do](#what-marks-can-do)
- [Formulas and prices](#formulas-and-prices)
- [Draw only what is new](#draw-only-what-is-new)
- [Let chance look for mistakes](#let-chance-look-for-mistakes)

## What one wants

A model writes `Some **bold** words`, and the pieces are `Some **bo`, `ld** w`, `ords`. After the first piece, a Markdown parser says: a paragraph with the text "Some \*\*bo". It is right. There is no bold word yet. But a moment later there is one, the asterisks are gone, and the reader has seen something flicker.

"It should not flicker" is hard to work with. This says the same, and can be checked:

> What is shown of a beginning of a text is a beginning of what is shown of the whole text.

"Some bo" is a beginning of "Some bold words". "Some \*\*bo" is not. Whenever you do not know what to do with something half, ask what the rule wants.

One could keep to the rule by showing nothing until all has come. So there is a second wish: show as much as you can.

## Read the whole text, each time

The obvious plan is to take each piece as it comes, look at it, and add something to the page. For that you have to remember where you are: in bold, in a list, in code. Then a piece ends between two asterisks, or a line that you took for a paragraph gets a line of `===` below it and was a heading all along.

What makes this hopeless is that nobody asks the Markdown where to cut. One server sends lines, another one words, a third whatever it has. So the same answer comes out well here and broken there. Version 0.2 of this library worked in that way, and lost its headings with a server that sent whole lines.

So forget the pieces. Keep the text so far, and make what is shown a function of that text alone:

```ts
shown = f(textSoFar);
```

Now it makes no difference how the text has come. There is nothing to remember, so nothing can be out of step. And every state that a reader can see can be had again in a test, with one string. That function is in `src/core/prepare.ts`.

Two questions are left. Does it not cost too much? And what does `f` do with the half things at the end?

## Cut it into blocks

An answer of 50 KB takes a parser and React some 20 milliseconds. Once, that is nothing. With each of thousands of pieces, it is a page that stutters.

But the beginning of a long text does not change any more. In Markdown, what stands above a blank line is mostly settled. So cut the text there, read each block alone, and keep what you have made of a block as long as its text is the same. Then only the last one costs anything.

"Mostly" is the work. This has blank lines in it and is one thing:

````md
- an item

  that goes on

  ```js
  code

  with a gap
  ```

- the next item
````

To know that, you have to know what each line lies in, and finding that out is the first half of what any Markdown parser does. Go down the text line by line, and keep account of the quotes and list items that are open, from the outside in. A line stays in a quote if it begins with `>`, and in an item if it is indented as far as the words of that item. What it does not stay in is closed. Then it may open something itself. And code between fences goes on until its end is seen, whatever is in it. This is `src/core/lines.ts`, the longest file of the core.

A cut is then made after a blank line, before a line that begins at the margin, is not in code, and is not the next item of a list (`src/core/blocks.ts`). Where that is not certain, there is no cut. A block that is too large costs a little time, but one that is too small is read wrongly. So this part only has to know when it is safe, and never has to know everything.

One thing reaches over blocks. `[the docs][1]` is a link only because somewhere there is `[1]: https://…`. So those lines are collected, and a block that uses one gets it put before its text (`src/core/definitions.ts`). Footnotes are worse, as they are numbered through the whole text. With the first one that is explained, the text is one block.

## Find the end

Only the end of a text can be half. What came before it has had its chance to be closed: `*` in one paragraph does not reach into the next, nor from one list item into another, nor out of the cell of a table. Such a stretch of words is called a leaf here (`src/core/leaves.ts`). So look for the last one, and leave everything else alone.

This matters more than it seems. Here only `**` is to be closed:

```md
- a *b
- c **d
```

Whoever counts asterisks through the whole list puts a `*` at its end as well, and the reader sees it.

## Cover what is not Markdown

The end is ``see `a**b` and **bo``. Which asterisks count? Not those in the code. Nor those in a formula, in an address, or behind a backslash.

If every rule has to think of that, some rule will forget it. So it is done once. Go through the words from left to right, note where code, formulas, addresses, tags and escaped characters are, and cover them (`src/core/spans.ts`):

```
see `a**b` and **bo
see ▒▒▒▒▒▒ and **bo
```

The covered text is just as long as the real one. So a rule looks for its marks in the covered one, and makes its change at the same place in the real one.

## Hide or close

Now for the half things themselves (`src/core/repair/`). Each can be shown as it is, which is mostly wrong. It can be closed, as if its end had come. Or it can be hidden until one knows more. The rule from the beginning decides:

| At the end stands                | What is done                       | Because                                                               |
| -------------------------------- | ---------------------------------- | --------------------------------------------------------------------- |
| `**bol`                          | closed: `**bol**`                  | the words are right already, and will be bold                         |
| `` `cod ``                       | closed                             | the same                                                              |
| `**`                             | hidden                             | nobody knows whether it begins something or ends it                   |
| `[the docs](https://exa`         | the words stay, the rest is hidden | there is no address yet                                               |
| `![a cat](https://exa`           | hidden                             | there will be a picture, and no words                                 |
| `\(\pi r`                        | hidden                             | the source of a formula is nothing for readers                        |
| `\| Name \| Size`                | hidden                             | only the line below will tell whether it is a table                   |
| `-`, `1.`, `##`, `- [ ]`         | hidden                             | an empty bullet is nothing, and `-` below a line makes that a heading |
| `<br`                            | hidden                             | it will be the end of a line                                          |
| code between fences              | shown                              | code can be shown as it comes                                         |
| two backticks at the end of that | hidden                             | they are the beginning of the fence that ends it                      |

The order counts. In `**[docs](htt` the link has to be mended first. Then the asterisks stand before the last word, and can be closed. And when all is hidden that has to be, there may be nothing left behind a bullet, so that is looked at once more.

Each of these is a small function that is given the text, and says what it changes: where, what is taken away, what is put there, and by which rule (`src/core/change.ts`). Changes that are written down can be tested, and they can be shown. The page explains itself with nothing but them.

## What marks can do

To close what is open, one has to know what is open, and with `*` that is an art of its own. In `2 * 3 * 4` nothing is. In `snake_case_name` nothing is. In `**a *b` two things are, and the last one has to be closed first: `***`.

CommonMark has rules for this, and they have to be followed to the letter, because the parser will. What marks can do goes by what stands on both sides of them: at the beginning of a word they can open, at its end they can close (`src/core/marks.ts`). The rest is a stack. What opens is put on it, and what closes takes the last one off that fits. What is on it in the end has to be closed (`src/core/repair/emphasis.ts`).

The rules go by spaces and punctuation, and that fails where words have no spaces between them. `**重点：**说明` is not bold by CommonMark: the second `**` stands between a colon and a letter, and is taken to belong to the letter. But everybody writes Chinese like that. So here such characters count as letters, whether they are signs or not. The core and the parser ask the same function (`src/react/marks.ts` hands it to the parser), so they cannot come to think differently of a text.

## Formulas and prices

Parsers take `$…$` for a formula. Models write `\(…\)`, and they write "$5 or $10". So before a parser gets the text, the first is written with dollars, and a dollar that is money gets a backslash (`src/core/notation.ts`).

What is money? Pandoc has had a rule for that for years. Something follows the first dollar at once, something stands right before the second one, and no digit follows that. So "$5 or $10" has no formula in it, and `$x^2$` is one.

Half a formula is harder. `$x` may become one, and `$HOME` will not. If both were hidden, a sentence about shell variables would stop in the middle. So only what looks like a formula is hidden: a single letter, a backslash, a bracket. And as soon as there are two plain words in a row, it was none.

## Draw only what is new

With React, a block is a component that is not drawn again as long as its text is the same (`src/react/StreamingMarkdown.tsx`). This is also why a selection in a block that is complete stays where it is.

In the last block, new words fade in. How does one know which are new? One does not have to. Each word is put into a `span` (`src/react/tail.ts`). When the block is drawn again, React compares the first span with the first one of before, and the second with the second. Those that were there stay the same elements, and an animation only runs when an element is made. A word that grows from "clos" to "closure" is the same element with another text.

Code is shown as it comes, but its colours could change with every character: a `"` makes a string of all that follows. So only lines that are complete are coloured, and the one that is being written is plain (`src/react/CodeBlock.tsx`).

## Let chance look for mistakes

You cannot think of everything that a model may write. But there is a rule that can be checked, so let a machine write the texts. `test/chance.ts` puts headings, lists, tables, code, formulas, links and prices together by chance, some of them in each other. For every beginning of every text, `test/beginnings.test.ts` asks the rule. The first run found 335 breaches in 300 texts. Among them were:

- A task behind whose box there was only `**`. With the asterisks hidden, an empty box was left.
- `***` right behind a bullet, which is also a line across the page.
- A price and a formula in one sentence, where all that was between the two became a formula.

When a text breaks the rule, its seed is in the message, so you can look at it again: `SEED=226 TEXTS=1 npm test`.

The blocks are checked in the same way. Read one by one, they have to come to the same as the whole text read at once, by the parser that draws them. And so are the components: a text that has come in pieces by chance has to leave the same page as one that was there from the beginning.

If you take one thing from here, take this. Find the sentence that says what is right, and let chance argue with it.
