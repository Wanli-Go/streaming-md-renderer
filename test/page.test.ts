import { describe, expect, it } from 'vitest';
import { WAYS } from '../page/src/bench/wrong.ts';
import { readPieceByPiece } from '../page/src/pieces/piecewise.ts';
import { piecesOf } from '../page/src/cutting.ts';
import { placeIn } from '../page/src/place.ts';
import { EXAMPLES, SHORT } from '../page/src/texts.ts';
import { parse, seenIn } from './reading.ts';

/** What the page for learning says has to be so. */
describe('the page', () => {
  it.each(EXAMPLES)('has nothing wrong anywhere in “$name”, and a parser alone has', ({ text }) => {
    const places = Array.from({ length: text.length }, (_, i) => text.slice(0, i + 1));
    const whole = { alone: WAYS.alone(text), library: WAYS.library(text, true) };
    expect(places.filter((it) => !whole.library.startsWith(WAYS.library(it)))).toEqual([]);
    expect(places.filter((it) => !whole.alone.startsWith(WAYS.alone(it))).length).toBeGreaterThan(20);
  });

  it.each(EXAMPLES)('begins “$name” where it says', (example) => {
    const { text, at } = placeIn(example);
    expect(text.slice(0, at).endsWith(example.at)).toBe(true);
  });

  it.each(['characters', 'fours', 'words', 'lines'] as const)('reads a text wrongly that comes in %s', (cut) => {
    const pieces = piecesOf(SHORT, cut);
    expect(pieces.join('')).toBe(SHORT);
    expect(seenIn(readPieceByPiece(pieces))).not.toBe(seenIn(parse(SHORT)));
  });
});
