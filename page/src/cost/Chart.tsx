import { useState, type PointerEvent } from 'react';
import type { Point } from './measure.tsx';

const [WIDTH, HEIGHT] = [640, 300];
const [LEFT, RIGHT, TOP, BOTTOM] = [44, 150, 16, 40];
const FRAME = 1000 / 60;
const SERIES = [
  { key: 'all', name: 'all of it again' },
  { key: 'last', name: 'only the last block' },
] as const;

const ms = (value: number): string => `${value < 10 ? value.toFixed(1) : Math.round(value)} ms`;

/** What a word costs, over how much of the text there is. */
export function Chart({ points }: { points: Point[] }) {
  const [chosen, setChosen] = useState<Point>();
  const most = Math.max(20, ...points.map(({ all }) => all)) * 1.05;
  const unit = [5, 10, 20, 50, 100, 200, 500].find((it) => most / it <= 5) ?? 1000;
  const x = (kilobytes: number) => LEFT + (kilobytes / 50) * (WIDTH - LEFT - RIGHT);
  const y = (value: number) => HEIGHT - BOTTOM - (value / most) * (HEIGHT - TOP - BOTTOM);
  const choose = ({ currentTarget, clientX }: PointerEvent<SVGSVGElement>) => {
    const box = currentTarget.getBoundingClientRect();
    const at = ((clientX - box.left) / box.width) * WIDTH;
    const far = ({ kilobytes }: Point) => Math.abs(x(kilobytes) - at);
    setChosen([...points].sort((a, b) => far(a) - far(b))[0]);
  };
  const last = points[points.length - 1];
  return (
    <figure className="chart">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label="What one more word costs, by the length of the text. The numbers are in the table below."
        onPointerMove={choose}
        onPointerLeave={() => setChosen(undefined)}
      >
        {Array.from({ length: Math.floor(most / unit) + 1 }, (_, i) => i * unit).map((value) => (
          <g key={value} className="grid">
            <line x1={LEFT} x2={WIDTH - RIGHT} y1={y(value)} y2={y(value)} />
            <text x={LEFT - 8} y={y(value) + 4} textAnchor="end">
              {value}
            </text>
          </g>
        ))}
        {[0, 10, 20, 30, 40, 50].map((it) => (
          <text key={it} x={x(it)} y={HEIGHT - BOTTOM + 18} textAnchor="middle">
            {it}
          </text>
        ))}
        <text x={x(25)} y={HEIGHT - 4} textAnchor="middle">
          kilobytes of text that have come
        </text>
        <line className="frame" x1={LEFT} x2={WIDTH - RIGHT} y1={y(FRAME)} y2={y(FRAME)} />
        <text x={LEFT + 6} y={y(FRAME) - 5}>
          one frame, 1/60 s
        </text>
        {SERIES.map(({ key, name }) => (
          <g key={key} className={`series ${key}`}>
            <polyline points={points.map((it) => `${x(it.kilobytes)},${y(it[key])}`).join(' ')} />
            {last && (
              <text x={x(last.kilobytes) + 10} y={y(last[key]) + 4}>
                {name}
              </text>
            )}
          </g>
        ))}
        {chosen && (
          <line className="chosen" x1={x(chosen.kilobytes)} x2={x(chosen.kilobytes)} y1={TOP} y2={HEIGHT - BOTTOM} />
        )}
        {chosen &&
          SERIES.map(({ key }) => (
            <circle key={key} className={key} cx={x(chosen.kilobytes)} cy={y(chosen[key])} r={4.5} />
          ))}
      </svg>
      <figcaption>
        Milliseconds for one more word.{' '}
        {chosen
          ? `At ${chosen.kilobytes} KB: ${ms(chosen.all)} for all of it, ${ms(chosen.last)} for the last block.`
          : 'Point at the lines for the numbers.'}
      </figcaption>
      <details>
        <summary>The numbers</summary>
        <table>
          <thead>
            <tr>
              <th>KB</th>
              {SERIES.map(({ key, name }) => (
                <th key={key}>{name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={point.kilobytes}>
                <td>{point.kilobytes}</td>
                {SERIES.map(({ key }) => (
                  <td key={key}>{ms(point[key])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
