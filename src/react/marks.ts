import { attention } from 'micromark-core-commonmark';
import type { Code, Construct } from 'micromark-util-types';
import type { Processor } from 'unified';
import type {} from 'remark-parse'; // its types say what a processor's `micromarkExtensions` are
import { abilityOf } from '../core/marks.ts';

const [STAR, UNDERSCORE, TILDE] = [42, 95, 126];
/** (The parser has a `null` for the end of the text, and numbers below zero for line breaks and tabs.) */
const charOf = (code: Code): string => (code === null || code < 0 ? '' : String.fromCharCode(code));

/**
 * What `*`, `_` and `~` can do is said by the core, in one place, so that the parser and the core never think
 * differently of a text. How they are read, and which of them belong together, stays the parser's.
 *
 * It goes after remark-gfm, which brings the `~`.
 */
export default function remarkMarks(this: Processor): void {
  const extensions = (this.data().micromarkExtensions ??= []);
  for (const { text } of extensions) {
    const strike = [text?.[TILDE] ?? []].flat().find((it) => it.name === 'strikethrough');
    if (strike) strike.tokenize = judged(strike).tokenize;
  }
  const emphasis = judged(attention);
  extensions.push({ text: { [STAR]: emphasis, [UNDERSCORE]: emphasis } });
}

function judged(construct: Construct): Construct {
  const { tokenize } = construct;
  return {
    ...construct,
    tokenize(effects, ok, nok) {
      const before = charOf(this.previous);
      const judge: typeof ok = (after) => {
        const marks = this.events[this.events.length - 1]![1];
        const text = this.sliceSerialize(marks);
        const { canOpen, canClose } = abilityOf(text[0]!, text.length, before, charOf(after));
        marks._open = canOpen;
        marks._close = canClose;
        return ok(after);
      };
      return tokenize.call(this, effects, judge, nok);
    },
  };
}
