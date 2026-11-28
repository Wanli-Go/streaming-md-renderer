import { memo, useMemo, type ReactNode } from 'react';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import type { Nodes, Parents } from 'mdast';
import { currencySigns } from '../core/normalize';
import { splitByCode } from '../core/scan';
import { highlight, resolveLanguage } from './prism';
import { REMARK_PLUGINS } from './syntax';

export interface MarkdownSourceProps {
  /** Markdown as it was typed. */
  text: string;
  className?: string;
}

/** A stretch of the text and how it shows: a class, or code highlighted in a language. */
interface Style {
  from: number;
  to: number;
  cls?: string;
  language?: string;
}

const parser = unified().use(remarkParse).use(REMARK_PLUGINS);
const FENCE = /^(`{3,}|~{3,})/;

/**
 * Markdown as it was typed — every character kept, the syntax included — styled by what it is: headings, bold,
 * italic, struck text, code (highlighted in its language) and a table's header. It is read as `StreamingMarkdown`
 * reads it, so what is styled is what a reply would render; a `*` between spaces or a lone price stays text.
 */
export const MarkdownSource = memo(function MarkdownSource({ text, className }: MarkdownSourceProps) {
  const pieces = useMemo(() => render(text, stylesOf(text)), [text]);
  return <div className={className ? `smd-source smd-tokens ${className}` : 'smd-source smd-tokens'}>{pieces}</div>;
});

function stylesOf(text: string): Style[] {
  const styles: Style[] = [];
  const at = (node: Nodes) => {
    const from = node.position?.start.offset;
    const to = node.position?.end.offset;
    return from === undefined || to === undefined ? undefined : { from, to };
  };
  // A node's own syntax: what of it its children leave ("# ", "~~", a cell's pipes).
  const syntax = (node: Parents, cls: string) => {
    const span = at(node);
    if (!span) return;
    let from = span.from;
    for (const child of node.children) {
      const c = at(child);
      if (!c) continue;
      if (c.from > from) styles.push({ from, to: c.from, cls });
      from = Math.max(from, c.to);
    }
    if (span.to > from) styles.push({ from, to: span.to, cls });
  };
  const visit = (node: Nodes) => {
    const span = at(node);
    if (!span) return;
    switch (node.type) {
      case 'heading':
        styles.push({ ...span, cls: 'smd-src-heading' });
        syntax(node, 'smd-src-mark');
        break;
      case 'strong':
        styles.push({ ...span, cls: 'smd-src-strong' });
        break;
      case 'emphasis':
        styles.push({ ...span, cls: 'smd-src-em' });
        break;
      case 'delete':
        styles.push({ ...span, cls: 'smd-src-del' });
        syntax(node, 'smd-src-mark');
        break;
      case 'inlineCode':
        styles.push({ ...span, cls: 'smd-src-code' });
        break;
      case 'code': {
        const source = text.slice(span.from, span.to);
        const fence = FENCE.exec(source);
        if (!fence) {
          styles.push({ ...span, cls: 'smd-src-code' }); // indented
          break;
        }
        // The fences as typed; the code between them highlighted.
        styles.push({ ...span, cls: 'smd-src-pre' });
        const open = source.indexOf('\n');
        if (open === -1) break;
        const last = source.lastIndexOf('\n');
        const closing = new RegExp(`^[ \\t]*${fence[1][0] === '`' ? '`' : '~'}{${fence[1].length},}[ \\t]*$`);
        const end = last > open && closing.test(source.slice(last + 1)) ? last + 1 : source.length;
        if (end > open + 1) styles.push({ from: span.from + open + 1, to: span.from + end, language: resolveLanguage(node.lang ?? undefined) });
        break;
      }
      case 'table': {
        const head = node.children[0];
        const row = head && at(head);
        if (row) styles.push({ ...row, cls: 'smd-src-heading' });
        head?.children.forEach((cell) => syntax(cell, 'smd-src-mark'));
        break;
      }
    }
    if ('children' in node) node.children.forEach(visit);
  };
  visit(parser.parse(currencyAside(text)));
  return styles;
}

/**
 * The text with each `$` that `StreamingMarkdown` escapes as a price swapped for another currency sign — the same
 * length, read alike around emphasis — so the parser sees what a reply's does at the same offsets.
 */
function currencyAside(text: string): string {
  const chars = text.split('');
  let offset = 0;
  for (const segment of splitByCode(text)) {
    if (segment.kind === 'text') for (const i of currencySigns(segment.value)) chars[offset + i] = '¤';
    offset += segment.value.length;
  }
  return chars.join('');
}

/** The text cut where a style begins or ends, each piece in the styles over it. */
function render(text: string, styles: Style[]): ReactNode[] {
  const cuts = [...new Set([0, text.length, ...styles.flatMap((s) => [s.from, s.to])])].sort((a, b) => a - b);
  const starts = [...styles].sort((a, b) => a.from - b.from);
  const pieces: ReactNode[] = [];
  let active: Style[] = [];
  let next = 0;
  for (let k = 0; k + 1 < cuts.length; k++) {
    const from = cuts[k];
    const piece = text.slice(from, cuts[k + 1]);
    active = active.filter((s) => s.to > from);
    for (; next < starts.length && starts[next].from <= from; next++) if (starts[next].to > from) active.push(starts[next]);
    const cls = active.flatMap((s) => s.cls ?? []).join(' ') || undefined;
    const code = active.find((s) => s.language !== undefined);
    if (code) pieces.push(<span key={from} className={cls} dangerouslySetInnerHTML={{ __html: highlight(piece, code.language!) }} />);
    else pieces.push(cls ? <span key={from} className={cls}>{piece}</span> : piece);
  }
  return pieces;
}
