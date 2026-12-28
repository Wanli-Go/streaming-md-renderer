/** Texts by chance, as models write them. The same seed makes the same text. */

/** Which ones are looked at: `SEED=<first> TEXTS=<how many> npm test`. */
const { SEED = '1', TEXTS = '60' } = process.env;
export const SEEDS = Array.from({ length: Number(TEXTS) }, (_, i) => Number(SEED) + i);

export type Random = () => number;

export function randomFrom(seed: number): Random {
  let state = seed * 2654435761;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = <T>(random: Random, of: readonly T[]): T => of[Math.floor(random() * of.length)]!;
const some = (random: Random, least: number, most: number, make: () => string, between = ' '): string =>
  Array.from({ length: least + Math.floor(random() * (most - least + 1)) }, make).join(between);

const WORDS =
  'the a closure keeps what it saw when made, so each call has its own count and none is lost 闭包 函数，记住 环境。 über naïve 3.14 v2 "quoted" (aside) snake_case_name 😀 — it’s'.split(
    ' ',
  );
const CODE = [
  'let n = 0;',
  'a ** b * c',
  'x = `t`',
  'if (a[0] < b_c) {',
  '',
  '  return ~~n;',
  '# a comment',
  '$HOME/bin',
];

const words = (random: Random, most = 5) => some(random, 1, most, () => pick(random, WORDS));

/** Marks right beside Chinese, with its signs and without spaces, tags of HTML, and line breaks by `<br>`. */
const TIGHT = [
  '说明**重点：**然后',
  '**“引用”**说',
  '他说**“你好”**，然后',
  '**（注）**后面',
  '见*重点。*后',
  '~~旧的：~~新的',
  '**重点：**`code`。',
];
const HTML = ['one<br>two', 'a<br/>**b**', '<BR />', 'a <b>c</b> *d*', '<i class="x_y_z">it</i>', '</div>'];

/** Words with something in them, which may have something in it, too. */
function inline(random: Random, depth = 0): string {
  const inner = () => (depth < 2 ? inline(random, depth + 1) : words(random, 2));
  const plain = () => pick(random, ['alpha', 'beta', '重点', 'gamma delta']);
  const one = (): string => {
    const kind = random();
    if (kind < 0.55) return words(random);
    if (kind < 0.65) return depth ? words(random) : `**${plain()} ${inner()} ${plain()}**`;
    if (kind < 0.71) return depth === 1 ? `*${plain()}*` : depth ? words(random) : `*${plain()}*`;
    if (kind < 0.74) return depth ? words(random) : `***${plain()}***`;
    if (kind < 0.77) return depth ? words(random) : `~~${plain()}~~`;
    if (kind < 0.86) return `\`${pick(random, ['code', 'a*b', 'f(x)[0]', 'snake_case', '$5'])}\``;
    if (kind < 0.92)
      return depth
        ? words(random)
        : `[${pick(random, ['the docs', '`push`', '**bold** link'])}](https://example.org/${pick(random, ['a', 'a_b_c', 'w/X_(y)', 'q?a=1&b=2'])})`;
    if (kind < 0.93) return depth ? words(random) : pick(random, random() < 0.6 ? TIGHT : HTML);
    if (kind < 0.94) return pick(random, ['$5', '$1,200.50', '5 * 3 * 2', '~5 km', '1 < 2']);
    if (kind < 0.98) return pick(random, ['\\(\\pi r^2\\)', '$x_1^2$', '$a$', '\\(a * b\\)']);
    return depth ? words(random) : `![a cat](https://example.org/cat_1.png)`;
  };
  return some(random, 1, 3, one);
}

const indent = (text: string, by: string) => text.replace(/\n(?=.)/g, `\n${by}`);

function fence(random: Random): string {
  const marks = pick(random, ['```', '```', '~~~', '````']);
  return `${marks}${pick(random, ['js', 'python', '', 'ts title="a"'])}\n${some(random, 0, 6, () => pick(random, CODE), '\n')}\n${marks}`;
}

function list(random: Random, depth = 0): string {
  const isNumbered = random() < 0.4;
  const isTasks = !isNumbered && random() < 0.2;
  const gap = random() < 0.3 ? '\n\n' : '\n';
  let n = 0;
  const item = () => {
    const marker = isNumbered ? `${++n}. ` : '- ';
    const kind = random();
    const below =
      depth < 2 && kind < 0.2
        ? `\n${list(random, depth + 1)}`
        : kind < 0.3
          ? `\n\n${fence(random)}`
          : kind < 0.4
            ? `\n\n${paragraph(random)}`
            : '';
    const mark = isTasks ? pick(random, ['[ ] ', '[x] ']) : '';
    return marker + indent(mark + inline(random) + below, ' '.repeat(marker.length));
  };
  return some(random, 1, 4, item, gap);
}

const paragraph = (random: Random): string => some(random, 1, 3, () => inline(random), pick(random, [' ', '\n']));

function table(random: Random): string {
  const cell = () => pick(random, ['1', 'a<br>b', '**重点：**好', '**two**', '`a`', 'x y', '$5', '数据', '*it*', '']);
  const width = 2 + Math.floor(random() * 2);
  const row = (make: () => string) => `| ${Array.from({ length: width }, make).join(' | ')} |`;
  const lead = random() < 0.3 ? 'So it is:\n' : '';
  return `${lead}${row(() => pick(random, ['Name', 'What', '名称']))}\n${row(() => pick(random, ['---', ':--', '--:']))}\n${some(random, 1, 3, () => row(cell), '\n')}`;
}

function block(random: Random): string {
  const kind = random();
  if (kind < 0.35) return paragraph(random);
  if (kind < 0.47) return `${'#'.repeat(1 + Math.floor(random() * 4))} ${inline(random, 1)}`;
  if (kind < 0.65) return list(random);
  if (kind < 0.76) return fence(random);
  if (kind < 0.84) return table(random);
  if (kind < 0.9) return `> ${paragraph(random).replace(/\n/g, '\n> ')}`;
  if (kind < 0.96)
    return pick(random, [
      '\\[\nE = mc^2\n\\]',
      '$$\n\\sum_{i=0}^n i\n$$',
      '$$ a_1 * b $$',
      '\\[ x \\]',
      '\\[\na = b\n- c * d\n+ e_1\n\\]',
      'So $$\na\n= b\n$$',
      '$$ a\n# b $$\nand on',
    ]);
  if (kind < 0.98) return pick(random, ['<br>\nnext **line**', '<div align="center">\n**in it**\n</div>']);
  return '---';
}

/** Links by a label, and footnotes, with what explains them. */
const LABELS = {
  uses: ['See [the docs][a], and [B] too.', '- by **[label][b c]**', 'A claim.[^1]', '*So*[^note] it is.'],
  links: ['[a]: https://example.org/a_b_c', '[b]: <https://example.org/b> "B"\n[B  C]: https://example.org/c'],
  notes: ['[^1]: The *source*.', '[^note]: One.\n\n    More of it.'],
};

export const textByChance = (random: Random): string => some(random, 1, 6, () => block(random), '\n\n');

/** What explains all labels but those of footnotes. */
export const LINKS = `${LABELS.links.join('\n\n')}\n\n`;

/** The same with links by a label. */
export const textWithLabels = (random: Random): string =>
  some(random, 2, 6, () => (random() < 0.5 ? pick(random, LABELS.uses.slice(0, 2)) : block(random)), '\n\n');

/** The same with footnotes as well, and with what explains them all anywhere, or nowhere. */
export function textWithNotes(random: Random): string {
  const part = () => {
    const kind = random();
    if (kind < 0.4) return pick(random, LABELS.uses);
    return kind < 0.6 ? pick(random, [...LABELS.links, ...LABELS.notes]) : block(random);
  };
  return some(random, 2, 7, part, '\n\n');
}

/** The text in pieces by chance. */
export function piecesOf(random: Random, text: string): string[] {
  const pieces: string[] = [];
  for (let at = 0; at < text.length;) {
    const length = 1 + Math.floor(random() * 12);
    pieces.push(text.slice(at, at + length));
    at += length;
  }
  return pieces;
}
