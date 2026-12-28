import { applyChanges, type Block, type Change } from '../../../src/core/index.ts';
import { RULES } from './rules.ts';

const AROUND = 26;
const written = (text: string): string => text.replace(/\n/g, '↵');

interface Step {
  change: Change;
  before: string;
  after: string;
}

/** The changes of a block, each with what stood around it when it was made. */
function stepsOf({ source, changes }: Block): Step[] {
  return changes.map((change, i) => {
    const text = applyChanges(source, changes.slice(0, i));
    const from = Math.max(0, change.at - AROUND);
    const end = change.at + change.cut.length;
    const before = `${from ? '…' : ''}${text.slice(from, change.at)}`;
    const after = `${text.slice(end, end + AROUND)}${end + AROUND < text.length ? '…' : ''}`;
    return { change, before: written(before), after: written(after) };
  });
}

/** What was done to the block that is being written, one after the other, and why. */
export function Changes({ block }: { block: Block | undefined }) {
  const steps = block ? stepsOf(block) : [];
  return (
    <section className="changes" aria-label="What was done to the end of the text">
      <h3>What was done to the end, and why</h3>
      {!steps.length && <p className="quiet">Nothing. It can be shown as it is.</p>}
      <ol>
        {steps.map(({ change, before, after }, i) => (
          <li key={i}>
            <code>
              {before}
              {change.cut && <del>{written(change.cut)}</del>}
              {change.put && <ins>{written(change.put)}</ins>}
              {after}
            </code>
            <span>
              {change.rule !== steps[i - 1]?.change.rule && (
                <>
                  <strong>{RULES[change.rule].name}.</strong> {RULES[change.rule].why}
                </>
              )}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
