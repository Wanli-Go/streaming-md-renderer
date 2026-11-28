import type { PluggableList } from 'unified';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkTilde from './remarkTilde';

/** The Markdown both views read: GFM, a single `~` striking only between whitespace, and `$` math. */
export const REMARK_PLUGINS: PluggableList = [remarkGfm, remarkTilde, [remarkMath, { singleDollarTextMath: true }]];
