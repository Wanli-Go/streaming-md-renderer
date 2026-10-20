/**
 * Code-aware scanning helpers.
 *
 * Markdown transforms (math normalisation, incomplete-syntax repair) must never
 * touch the inside of fenced code blocks or inline code spans. `splitByCode`
 * cuts a markdown string into alternating prose / code segments so callers can
 * rewrite prose only and glue everything back together losslessly.
 */

export interface Segment {
  kind: 'text' | 'fence' | 'code';
  value: string;
}

const FENCE_OPEN = /^( {0,3})(`{3,}|~{3,})[^\n]*$/;

/** Split markdown into prose, fenced-code and inline-code segments (lossless). */
export function splitByCode(markdown: string): Segment[] {
  const segments: Segment[] = [];
  const lines = markdown.split('\n');
  let prose: string[] = [];

  const flushProse = () => {
    if (prose.length === 0) return;
    segments.push(...splitInlineCode(prose.join('\n')));
    prose = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const open = FENCE_OPEN.exec(lines[i]);
    if (!open) {
      prose.push(lines[i]);
      continue;
    }
    // A fence: collect until a closing fence of the same char and >= length.
    const marker = open[2];
    const closing = new RegExp(`^ {0,3}${marker[0] === '`' ? '`' : '~'}{${marker.length},}\\s*$`);
    const fence: string[] = [lines[i]];
    let j = i + 1;
    for (; j < lines.length; j++) {
      fence.push(lines[j]);
      if (closing.test(lines[j])) break;
    }
    // Keep the newline that separated prose from the fence on the prose side.
    if (prose.length) {
      prose.push('');
      flushProse();
    }
    const isLast = j >= lines.length - 1;
    segments.push({ kind: 'fence', value: fence.join('\n') + (isLast ? '' : '\n') });
    i = j;
  }
  flushProse();
  return segments;
}

/** Split prose into text and inline code spans (`code`, ``code``). */
function splitInlineCode(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  let i = 0;
  while (i < text.length) {
    if (text[i] !== '`') {
      i++;
      continue;
    }
    let run = 1;
    while (text[i + run] === '`') run++;
    const ticks = '`'.repeat(run);
    // Find a closing run of exactly the same length.
    let search = i + run;
    let close = -1;
    while (search < text.length) {
      const idx = text.indexOf(ticks, search);
      if (idx === -1) break;
      let len = run;
      while (text[idx + len] === '`') len++;
      if (len === run && text[idx - 1] !== '`') {
        close = idx;
        break;
      }
      search = idx + len;
    }
    if (close === -1) {
      i += run; // unmatched run: treat as literal text
      continue;
    }
    if (i > last) out.push({ kind: 'text', value: text.slice(last, i) });
    out.push({ kind: 'code', value: text.slice(i, close + run) });
    i = close + run;
    last = i;
  }
  if (last < text.length) out.push({ kind: 'text', value: text.slice(last) });
  return out;
}

/** Apply `fn` to prose only; code segments pass through untouched. */
export function mapProse(markdown: string, fn: (text: string) => string): string {
  return splitByCode(markdown)
    .map((s) => (s.kind === 'text' ? fn(s.value) : s.value))
    .join('');
}
