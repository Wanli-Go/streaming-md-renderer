import { isOpenFence } from './blocks';
import { splitByCode } from './scan';

/**
 * Make the *trailing* block of a still-streaming message render cleanly.
 *
 * A half-received block is usually not valid markdown yet: `**bol` shows the
 * asterisks, `[link](htt` shows brackets, a lone `- ` renders an empty bullet,
 * a table header without its delimiter row is just pipes. Instead of flashing
 * that raw syntax, close or hide it until the rest arrives. Completed blocks
 * are never touched, so the final render is exactly the model's markdown.
 */
export function repairTail(block: string): string {
  if (!block || isOpenFence(block)) return block;

  const trailing = /\s*$/.exec(block)?.[0] ?? '';
  let body = block.slice(0, block.length - trailing.length);

  // 1. A last line that is only a block marker ("-", "1.", "##", ">", "``").
  body = body.replace(/(^|\n)[ \t]*(#{1,6}|[-*+]|\d{1,3}[.)]|>|`{1,2}|~{1,2}|\|)[ \t]*$/, '$1');

  // 2. Tables: hide a header row until its delimiter row is usable.
  const lines = body.split('\n');
  if (lines.length === 1 && /^\s*\|/.test(lines[0])) return '';
  if (lines.length === 2 && /^\s*\|/.test(lines[0]) && /^\s*\|?[\s:|-]*$/.test(lines[1])) {
    const headerCells = lines[0].split('|').filter((c) => c.trim()).length;
    const delimiterCells = lines[1].split('|').filter((c) => /-/.test(c)).length;
    if (delimiterCells < headerCells) return '';
  }

  // 3. Unclosed display math: hide it until the closing $$ arrives.
  const prose = splitByCode(body);
  const proseText = prose.filter((s) => s.kind === 'text').map((s) => s.value).join('');
  if (((proseText.match(/\$\$/g) ?? []).length) % 2 === 1) {
    body = body.slice(0, body.lastIndexOf('$$')).replace(/\s*$/, '');
  }

  // 4. Incomplete links / images at the very end.
  body = body
    .replace(/!\[[^\]\n]*\]\([^)\n]*$/, '')
    .replace(/!\[[^\]\n]*$/, '')
    .replace(/\[([^\]\n]*)\]\([^)\n]*$/, '$1')
    .replace(/\[([^\]\n]*)$/, '$1');

  // 5. A delimiter run that was *just* typed ("**", "~", "_") has nothing to
  //    close yet — drop it, then close what is still open. Closers must hug
  //    the text: "**bold **" would not close in CommonMark.
  body = body.replace(/(^|[^*_~\\])[*_~]+$/, '$1');
  const inner = /\s*$/.exec(body)?.[0] ?? '';
  body = body.slice(0, body.length - inner.length);
  const closers = unclosedInline(body);
  return body + closers + inner + trailing;
}

interface Opener {
  token: string;
  index: number;
}

function unclosedInline(body: string): string {
  const openers: Opener[] = [];
  const segments = splitByCode(body);
  let offset = 0;
  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    if (seg.kind === 'text') {
      // An unmatched backtick run left in prose means an open inline code span.
      const tick = /`+/g;
      let m: RegExpExecArray | null;
      let lastTick: Opener | null = null;
      while ((m = tick.exec(seg.value))) lastTick = { token: m[0], index: offset + m.index };
      const text = lastTick ? seg.value.slice(0, lastTick.index - offset) : seg.value;
      openers.push(...emphasisOpeners(text, offset));
      if (lastTick && s === segments.length - 1) openers.push(lastTick);
    }
    offset += seg.value.length;
  }
  return openers
    .sort((a, b) => b.index - a.index)
    .map((o) => o.token)
    .join('');
}

/** Find emphasis delimiters that are still open at the end of `text`. */
function emphasisOpeners(text: string, offset: number): Opener[] {
  const result: Opener[] = [];
  const stack = new Map<string, number[]>();
  const push = (tok: string, i: number) => {
    const list = stack.get(tok) ?? [];
    if (list.length) list.pop();
    else list.push(i);
    stack.set(tok, list);
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === '~' && text[i + 1] === '~') {
      push('~~', i);
      i++;
      continue;
    }
    if (ch !== '*' && ch !== '_') continue;

    let run = 1;
    while (text[i + run] === ch) run++;
    const prev = text[i - 1] ?? '\n';
    const next = text[i + run] ?? '\n';
    const atLineStart = prev === '\n' || /^\s*$/.test(text.slice(text.lastIndexOf('\n', i - 1) + 1, i));

    // "* item" bullets and "2 * 3" arithmetic are not emphasis.
    if (run === 1 && ch === '*' && /\s/.test(next) && (atLineStart || /\s/.test(prev))) {
      continue;
    }
    // snake_case and other intraword underscores are not emphasis.
    if (ch === '_' && /[\p{L}\p{N}]/u.test(prev) && /[\p{L}\p{N}]/u.test(next)) {
      i += run - 1;
      continue;
    }
    if (run >= 2) push(ch.repeat(2), i);
    if (run === 1 || run === 3) push(ch, i + (run === 3 ? 2 : 0));
    i += run - 1;
  }

  for (const [token, indices] of stack) {
    for (const index of indices) {
      // Only close if the opener is followed by content (not "** " dangling).
      const after = text.slice(index + token.length);
      if (after.trim()) result.push({ token, index: offset + index });
    }
  }
  return result;
}
