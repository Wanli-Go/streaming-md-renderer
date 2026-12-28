import type { Rule } from '../../../src/core/index.ts';

/** What each rule does, and why, in a few words. */
export const RULES: Record<Rule, { name: string; why: string }> = {
  'open-emphasis': {
    name: 'Open marks',
    why: 'They will be closed later. So they are closed now, the last one first.',
  },
  'fresh-delimiter': {
    name: 'Marks that have just come',
    why: 'Do they begin something, or end it? The next character will tell. Until then they are hidden.',
  },
  'open-code': { name: 'Open code', why: 'The backtick that ends it has not come yet. So one is put there.' },
  'open-link': { name: 'Open link', why: 'It leads nowhere yet. Its words stay, and what is around them is hidden.' },
  'open-math': {
    name: 'Open formula',
    why: 'Nobody wants to read half a formula in TeX. It is hidden until it is complete.',
  },
  'table-head': {
    name: 'Head of a table',
    why: 'Is it one? Only the line of dashes below it will tell. Until that is complete, the row is hidden.',
  },
  'lone-marker': {
    name: 'Marker without words',
    why: 'It would show as an empty bullet, or as the character that it is. It waits for its words.',
  },
  'half-fence': { name: 'Half a fence', why: 'These backticks are about to end the code. They are no part of it.' },
  'math-notation': { name: 'How a formula is written', why: 'Models write \\(x\\), and parsers know $x$.' },
  money: { name: 'A price', why: 'With a backslash, a dollar stays a dollar, and does not begin a formula.' },
  definition: {
    name: 'Where a link leads',
    why: 'Each block is read alone. So it is told the address that stands elsewhere.',
  },
};
