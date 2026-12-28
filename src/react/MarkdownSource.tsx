'use client';
import { memo, useMemo } from 'react';
import type { Highlight } from './config.ts';
import { piecesOf, stylesOf, type Piece } from './typed.ts';

export interface MarkdownSourceProps {
  /** Markdown, as somebody has typed it. */
  text: string;
  className?: string | undefined;
  /** Colours code between fences. */
  highlight?: Highlight | undefined;
  /** What is between dollars is a formula, and nothing in it is bold. */
  math?: boolean | undefined;
}

/**
 * Markdown as it was typed, with every character still there, and styled by what it is: headings, bold, italic and
 * struck words, code, the head of a table. For what somebody has written to a model.
 */
export const MarkdownSource = memo(function MarkdownSource(props: MarkdownSourceProps) {
  const { text, className, highlight, math = false } = props;
  const pieces = useMemo(() => piecesOf(text, stylesOf(text, math)), [text, math]);
  return (
    <div className={className ? `smd-source smd-tokens ${className}` : 'smd-source smd-tokens'}>
      {pieces.map((piece) => show(piece, highlight))}
    </div>
  );
});

function show({ from, text, styles }: Piece, highlight: Highlight | undefined) {
  const names = styles.flatMap(({ name }) => (name ? [`smd-src-${name}`] : [])).join(' ');
  const language = styles.find((style) => style.language !== undefined)?.language;
  const html = language === undefined ? undefined : highlight?.(text, language);
  if (html !== undefined) return <span key={from} className={names} dangerouslySetInnerHTML={{ __html: html }} />;
  return names ? (
    <span key={from} className={names}>
      {text}
    </span>
  ) : (
    text
  );
}
