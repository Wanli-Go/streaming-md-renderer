import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { describe, expect, it } from 'vitest';
import { prepare } from '../src/core/index.ts';
import { pick, randomFrom, SEEDS } from './chance.ts';
import { parse, seenIn, shapeOf } from './reading.ts';

/** What of a text is bold, in italics, or struck. */
function marked(text: string): string[] {
  const found: string[] = [];
  const look = (node: ReturnType<typeof parse>['children'][number]): void => {
    if (['strong', 'emphasis', 'delete'].includes(node.type)) found.push(seenIn(node));
    if ('children' in node) node.children.forEach(look);
  };
  parse(text).children.forEach(look);
  return found;
}

describe('marks', () => {
  it.each([
    ['**重点：**说明', '重点：'],
    ['说明**（注意）**后面', '（注意）'],
    ['他说**“你好”**，然后', '“你好”'],
    ['请看**`code`**文件', 'code'],
    ['*重点。*后面', '重点。'],
    ['~~旧的：~~新的', '旧的：'],
    ['**日本語。**テスト', '日本語。'],
    ['**"한국어"**는', '"한국어"'],
    ['**重点：**text', '重点：'],
  ])('work beside Chinese, Japanese and Korean: %s', (text, expected) => {
    expect(marked(text)).toEqual([expected]);
  });

  it.each(['2 * 3 * 4', 'snake_case_name', '价格 * 数量 * 2', 'a**"b"**c', '~5 km (~3 miles)', '3~5 天，100~200 元'])(
    'mean nothing in: %s',
    (text) => {
      expect(marked(text)).toEqual([]);
    },
  );

  it('are closed at the end as they will be read', () => {
    const [block] = prepare('说明**重点：', { streaming: true });
    expect(block!.markdown).toBe('说明**重点：**');
    expect(prepare('**重点：**说', { streaming: true })[0]!.changes).toEqual([]);
  });

  it('are read as CommonMark has it where there is no such character, by chance', () => {
    const plain = unified().use(remarkParse).use(remarkGfm);
    const pieces = ['a', 'b ', ' ', '.', '“', '”', '(', '*', '**', '***', '_', '__', '~~', '`c`'];
    for (const seed of SEEDS) {
      const random = randomFrom(seed);
      for (let i = 0; i < 40; i++) {
        const text = `x${Array.from({ length: 1 + Math.floor(random() * 12) }, () => pick(random, pieces)).join('')}`;
        expect(shapeOf(parse(text)), text).toEqual(shapeOf(plain.parse(text)));
      }
    }
  });
});
