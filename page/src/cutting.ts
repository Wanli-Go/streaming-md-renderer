/** The ways in which a text may come. */
export const CUTS = ['characters', 'fours', 'words', 'lines', 'chance'] as const;
export type Cut = (typeof CUTS)[number];

export const CUT_NAMES: Record<Cut, string> = {
  characters: 'single characters',
  fours: 'four characters',
  words: 'words',
  lines: 'lines',
  chance: 'pieces by chance',
};

export function piecesOf(text: string, cut: Cut): string[] {
  if (cut === 'characters') return [...text];
  if (cut === 'fours') return text.match(/[^]{1,4}/gu) ?? [];
  if (cut === 'words') return text.match(/\s*\S+|\s+/g) ?? [];
  if (cut === 'lines') return text.match(/[^\n]*\n|[^\n]+/g) ?? [];
  const pieces: string[] = [];
  for (let at = 0; at < text.length; at += pieces[pieces.length - 1]!.length)
    pieces.push(text.slice(at, at + 1 + Math.floor(Math.random() * 14)));
  return pieces;
}
