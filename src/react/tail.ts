import type { Element, ElementContent, Root, RootContent } from 'hast';
import { wordsIn } from '../core/index.ts';

/**
 * What is done to the last block while it is being written: its words are put into elements of their own, which fade in,
 * and a caret stands at its end.
 *
 * A word fades in once and never again, and nobody has to remember which ones have. React does: a word that was there
 * before is the same element, by its place among its neighbours, and an animation only begins when an element is made.
 */
export interface TailOptions {
  animate: boolean;
  caret: boolean;
  /** The block ends in code that has not been closed. */
  isOpenCode: boolean;
}

export default function rehypeTail({ animate, caret, isOpenCode }: TailOptions) {
  return (tree: Root): void => {
    // (What stands before the last part of the block has been there for a while.)
    const last = tree.children.findLast((it) => it.type === 'element');
    if (isOpenCode) markOpenCode(tree);
    else if (animate && last) wrapWords(last);
    if (caret && !isOpenCode) putCaret(tree);
  };
}

/** Code and formulas are drawn by somebody else, as a whole. */
const WHOLE = new Set(['pre', 'code']);

const element = (tagName: string, className: string, children: ElementContent[] = []): Element => ({
  type: 'element',
  tagName,
  properties: { className: [className] },
  children,
});

function wrapWords(parent: Element): void {
  if (WHOLE.has(parent.tagName)) return;
  parent.children = parent.children.flatMap((child): ElementContent[] => {
    if (child.type === 'element') wrapWords(child);
    if (child.type !== 'text') return [child];
    return wordsIn(child.value).map((value) => {
      const text = { type: 'text', value } as const;
      return value.trim() ? element('span', 'smd-fade', [text]) : text;
    });
  });
}

const HOLDS_WORDS = new Set('p li h1 h2 h3 h4 h5 h6 td th blockquote strong em del a'.split(' '));

type Parent = Root | Element;
const isSeen = (it: RootContent): boolean => it.type === 'element' || (it.type === 'text' && !!it.value.trim());

/** Puts the caret behind the last word, inside of whatever that is in. */
function putCaret(root: Root): void {
  let host: Parent = root;
  for (;;) {
    const last: RootContent | undefined = host.children.findLast(isSeen);
    const goesIn = last?.type === 'element' && (HOLDS_WORDS.has(last.tagName) || ['ul', 'ol'].includes(last.tagName));
    if (!goesIn) break;
    host = last;
  }
  // (An `i` is counted apart from the words' `span`s, so none of those is taken for another one.)
  if (host.type === 'element' && HOLDS_WORDS.has(host.tagName)) {
    const caret = element('i', 'smd-caret');
    caret.properties.ariaHidden = 'true';
    host.children.push(caret);
  }
}

/** The last code block is the open one. */
function markOpenCode(parent: Parent): boolean {
  for (const child of [...parent.children].reverse()) {
    if (child.type !== 'element') continue;
    if (child.tagName === 'pre') child.properties.dataOpen = true;
    if (child.tagName === 'pre' || markOpenCode(child)) return true;
  }
  return false;
}
