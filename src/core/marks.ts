import { CJK } from './cjk.ts';

const isSpace = (char: string): boolean => /^\s?$/.test(char);
const isPunctuation = (char: string): boolean => /[\p{P}\p{S}]/u.test(char);
/** (Beyond the first 65,536 characters it is given half a character. The first half of a rare Chinese one is known.) */
const isCjk = (char: string): boolean => IS_CJK.test(char);
const IS_CJK = new RegExp(`[${CJK}\\uD840-\\uD8BF]`, 'u');

/**
 * Whether marks can begin something, and whether they can end it. That goes by what stands on both sides of them, and
 * it is why "2 * 3" has no emphasis: marks belong to the word that they touch.
 *
 * Between a sign and a letter, as in `(**a**)b`, CommonMark takes marks to belong to the sign. That works where words
 * have spaces around them. Chinese has none, and there `**重点：**说明` would stay as it is, with its asterisks. So a sign
 * that is Chinese, Japanese or Korean counts as a letter here, and so does any sign with such a character on the other
 * side of the marks. Without these characters all is as CommonMark has it.
 *
 * And GFM lets one `~` strike text as `~~` does, so that two tildes which only mean "about" pair up: "~5 km (~3 miles)"
 * comes out with "5 km (" struck. Here one `~` begins only after white space, and ends only before it.
 */
export function abilityOf(char: string, length: number, before: string, after: string) {
  if (char === '~' && length === 1)
    return { canOpen: isSpace(before) && !isSpace(after), canClose: isSpace(after) && !isSpace(before) };
  const isSign = (it: string) => isPunctuation(it) && !isCjk(it);
  const isBetweenSigns = isSign(before) && isSign(after);
  // (On its side towards a `~`, a `*` or `_` is always free: `a**~~b~~**`.)
  const isFree = (it: string) => it === '~' && char !== '~';
  const isLeft =
    isFree(after) || (!isSpace(after) && (!isSign(after) || isBetweenSigns || isSpace(before) || isCjk(before)));
  const isRight =
    isFree(before) || (!isSpace(before) && (!isSign(before) || isBetweenSigns || isSpace(after) || isCjk(after)));
  if (char !== '_') return { canOpen: isLeft, canClose: isRight };
  // (In snake_case the `_` is a letter like any other.)
  return {
    canOpen: isLeft && (!isRight || isPunctuation(before)),
    canClose: isRight && (!isLeft || isPunctuation(after)),
  };
}
