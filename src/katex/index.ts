'use client';
import katex from 'katex';
import { createElement, memo } from 'react';
import type { MathProps } from '../react/config.ts';

/** (What cannot be read as a formula is shown as it was written, in the colour of a mistake.) */
const OPTIONS = {
  throwOnError: false,
  strict: 'ignore',
  errorColor: 'var(--smd-error, light-dark(#b91c1c, #f87171))',
} as const;

/** Draws a formula with KaTeX. The page also needs its styles: `katex/dist/katex.min.css`. */
export const Katex = memo(function Katex({ tex, isBlock }: MathProps) {
  try {
    const html = katex.renderToString(tex, { ...OPTIONS, displayMode: isBlock });
    return createElement('span', { className: 'smd-math', dangerouslySetInnerHTML: { __html: html } });
  } catch {
    return createElement('span', { className: 'katex-error', style: { color: OPTIONS.errorColor } }, tex);
  }
});
