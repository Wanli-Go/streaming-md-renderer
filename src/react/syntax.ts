import type { PluggableList } from 'unified';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkFormula from './formula.ts';
import remarkHtml from './html.ts';
import remarkMarks from './marks.ts';

/** The Markdown that is read: that of GitHub, but for what these say of marks and HTML. And formulas between dollars. */
export const SYNTAX: PluggableList = [remarkGfm, remarkMarks, remarkHtml];
export const SYNTAX_WITH_MATH: PluggableList = [...SYNTAX, remarkMath, remarkFormula];
