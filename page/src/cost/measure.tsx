import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Katex } from '../../../src/katex/index.ts';
import { highlight } from '../../../src/prism/index.ts';
import { StreamingMarkdown } from '../../../src/react/index.ts';
import { Alone } from '../bench/Alone.tsx';
import { EXAMPLES } from '../texts.ts';

/** What one more word costs, in milliseconds, when so much of a text has come. */
export interface Point {
  kilobytes: number;
  /** All of it is read and drawn again. */
  all: number;
  /** It is cut into blocks, and only the last one is read and drawn. */
  last: number;
}

/** Measured in December 2026 on one computer, with this page. */
export const BEFORE: Point[] = [
  { kilobytes: 1, all: 1.2, last: 0.1 },
  { kilobytes: 5, all: 2.7, last: 0.1 },
  { kilobytes: 10, all: 5.2, last: 0.2 },
  { kilobytes: 20, all: 8.9, last: 0.3 },
  { kilobytes: 30, all: 13, last: 0.4 },
  { kilobytes: 40, all: 18, last: 0.5 },
  { kilobytes: 50, all: 22, last: 0.6 },
];

const SIZES = [1, 5, 10, 20, 30, 40, 50];
const TIMES = 7;

const middle = (numbers: number[]): number => numbers.sort((a, b) => a - b)[Math.floor(numbers.length / 2)]!;

/** Measures here and now. The numbers come one after the other, so that the page can show them. */
export async function measure(onPoints: (points: Point[]) => void): Promise<void> {
  const part = `${EXAMPLES[0]!.text}\n`;
  const text = part.repeat(Math.ceil(52_000 / part.length));
  const place = document.createElement('div');
  const points: Point[] = [];
  for (const kilobytes of SIZES) {
    const costOf = (Way: typeof Alone): number => {
      const root = createRoot(place);
      const draw = (length: number) => flushSync(() => root.render(<Way text={text.slice(0, length)} />));
      draw(kilobytes * 1000);
      const times = Array.from({ length: TIMES }, (_, i) => {
        const begin = performance.now();
        draw(kilobytes * 1000 + (i + 1) * 6);
        return performance.now() - begin;
      });
      root.unmount();
      return middle(times);
    };
    points.push({ kilobytes, all: costOf(Alone), last: costOf(Blocks) });
    onPoints([...points]);
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
}

const Blocks = ({ text }: { text: string }) => (
  <StreamingMarkdown text={text} streaming animate={false} highlight={highlight} math={Katex} />
);
