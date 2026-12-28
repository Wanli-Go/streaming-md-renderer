import type { PluggableList } from 'unified';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkFormula from './formula.ts';
import remarkTilde from './tilde.ts';

/** The Markdown that is read: that of GitHub, with a narrower `~`, and formulas between dollars. */
export const SYNTAX: PluggableList = [remarkGfm, remarkTilde];
export const SYNTAX_WITH_MATH: PluggableList = [...SYNTAX, remarkMath, remarkFormula];
