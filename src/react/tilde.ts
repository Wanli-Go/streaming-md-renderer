import type { Processor } from 'unified';
import type {} from 'remark-parse'; // its types say what a processor's `micromarkExtensions` are

const TILDE = 126;
const isSpace = (code: number | null) => code === null || code < 0 || /\s/.test(String.fromCodePoint(code));

/**
 * GFM lets one `~` strike text as `~~` does, so two tildes that only mean "about" pair up: "~5 km (~3 miles)" comes out
 * with "5 km (" struck, and "3~5 … 100~200" likewise. Here a single `~` opens only after white space and closes only
 * before it (the edges of a line or a table cell count); `~~` is as GFM has it.
 *
 * It goes after remark-gfm: it narrows what the tokenizer there says that a lone tilde may do. The pairing stays GFM's.
 */
export default function remarkTilde(this: Processor): void {
  const strike = (this.data('micromarkExtensions') ?? [])
    .flatMap((extension) => extension.text?.[TILDE] ?? [])
    .find((construct) => construct.name === 'strikethrough');
  if (!strike) return;
  const { tokenize } = strike;
  strike.tokenize = function (effects, ok, nok) {
    const before = this.previous;
    const narrowed: typeof ok = (after) => {
      const run = this.events[this.events.length - 1]![1]; // the tildes just read
      if (run.end.offset - run.start.offset === 1) {
        run._open &&= isSpace(before);
        run._close &&= isSpace(after);
      }
      return ok(after);
    };
    return tokenize.call(this, effects, narrowed, nok);
  };
}
