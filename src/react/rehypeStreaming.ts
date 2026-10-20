import type { Element, ElementContent, Root, RootContent, Text } from 'hast';

/**
 * Split text into animation units: whitespace runs, single CJK characters
 * (Chinese/Japanese/Korean models stream one or two characters per token), and
 * other non-space runs (words, numbers, punctuation clusters).
 */
export function segmentText(text: string): string[] {
  return text.match(/\s+|[\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\u3000-\u303F\uFF00-\uFFEF]|[^\s\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\u3000-\u303F\uFF00-\uFFEF]+/g) ?? [];
}

const SKIP_TAGS = new Set(['pre', 'code', 'svg', 'math', 'annotation', 'semantics']);

const classList = (el: Element): string[] => {
  const cls: unknown = el.properties?.className;
  if (Array.isArray(cls)) return cls.map(String);
  return typeof cls === 'string' ? cls.split(' ') : [];
};
const hasClass = (el: Element, name: string) => classList(el).includes(name);
const isSkipped = (el: Element): boolean =>
  SKIP_TAGS.has(el.tagName) || classList(el).some((c) => c.startsWith('katex'));

const fadeSpan = (value: string): Element => ({
  type: 'element',
  tagName: 'span',
  properties: { className: ['smd-fade'] },
  children: [{ type: 'text', value }],
});

function wrapWords(parent: Root | Element): void {
  const next: (RootContent | ElementContent)[] = [];
  for (const child of parent.children) {
    if (child.type === 'text') {
      for (const piece of segmentText((child as Text).value)) {
        next.push(/^\s+$/.test(piece) ? { type: 'text', value: piece } : fadeSpan(piece));
      }
    } else {
      if (child.type === 'element' && !isSkipped(child)) wrapWords(child);
      next.push(child);
    }
  }
  parent.children = next as typeof parent.children;
}

const INLINE_HOSTS = new Set(['p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'td', 'th', 'blockquote', 'strong', 'em', 'del', 'a']);

const STOP_TAGS = new Set(['table', 'hr', 'br', 'img', 'input']);

/** Append the streaming caret to the innermost last text container. */
function appendCaret(root: Root): void {
  let host: Root | Element = root;
  for (;;) {
    const last: RootContent | ElementContent | undefined = [...host.children]
      .reverse()
      .find((c) => c.type === 'element' || (c.type === 'text' && c.value.trim() !== ''));
    if (!last || last.type !== 'element' || isSkipped(last) || STOP_TAGS.has(last.tagName)) break;
    if (hasClass(last, 'smd-fade')) break; // a word, not a container
    host = last;
  }
  if (host.type === 'root' || !INLINE_HOSTS.has(host.tagName)) return;
  // <i> keeps its own React key counter, so it never steals a word span's key.
  host.children.push({
    type: 'element',
    tagName: 'i',
    properties: { className: ['smd-caret'], ariaHidden: 'true' },
    children: [],
  });
}

export interface RehypeStreamingOptions {
  fade?: boolean;
  caret?: boolean;
}

/** rehype plugin used only for the trailing block of a streaming message. */
export default function rehypeStreaming(options: RehypeStreamingOptions = {}) {
  return (tree: Root) => {
    if (options.fade) wrapWords(tree);
    if (options.caret) appendCaret(tree);
  };
}
