const CJK = '\\u2E80-\\u9FFF\\uAC00-\\uD7AF\\uF900-\\uFAFF\\uFF00-\\uFFEF';
const PIECES = new RegExp(`\\s+|[${CJK}]|[^\\s${CJK}]+`, 'g');

/**
 * What comes in as one: a word with what hangs on it, or white space. Chinese, Japanese and Korean have no spaces to go
 * by, so there it is each character.
 */
export const wordsIn = (text: string): string[] => text.match(PIECES) ?? [];
