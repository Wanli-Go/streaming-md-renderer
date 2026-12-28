import { CJK } from './cjk.ts';

const PIECES = new RegExp(`\\s+|[${CJK}]|[^\\s${CJK}]+`, 'gu');

/**
 * What comes in as one: a word with what hangs on it, or white space. Chinese, Japanese and Korean have no spaces to go
 * by, so there it is each character.
 */
export const wordsIn = (text: string): string[] => text.match(PIECES) ?? [];
