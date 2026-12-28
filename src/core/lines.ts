/**
 * What a line lies in. This is the first half of what any Markdown parser does: going down the text line by line, it
 * keeps account of the quotes and list items that are open, and of code that has not ended.
 */

/** Something that lines lie in. An item's lines are indented by its `width`, a quote's begin with `>`. */
type Container = { kind: 'quote' } | { kind: 'item'; width: number };

/**
 * Something that goes on until its end is seen, whatever its lines look like: code in fences, HTML of the kind that may
 * have blank lines in it, and a formula, which may not.
 */
interface Open {
  kind: 'fence' | 'html' | 'math';
  end: RegExp;
  /** How many containers it lies in. It ends with them, too. */
  depth: number;
  /** Where it begins. */
  from: number;
}

export type LineKind = 'blank' | 'text' | 'heading' | 'break' | 'row' | 'fence' | 'html' | 'indented';

export interface Line {
  from: number;
  /** Its end, without the line break. */
  to: number;
  kind: LineKind;
  /** Where its own words begin, behind quote marks, list markers and indentation. */
  words: number;
  /** (Also in code, where its kind is another one.) */
  isBlank: boolean;
  isIndented: boolean;
  /** It has a quote mark or a list marker that begins something. */
  opens: boolean;
  /** Its words go on where those of the line before have stopped. */
  goesOn: boolean;
  /** It lies in code or HTML that began before it. */
  isInside: boolean;
  /** It could be the next item of a list that the lines before it belong to. */
  isNextItem: boolean;
}

/** A place in a line. Tabs make the column another number than the index. */
interface Place {
  at: number;
  column: number;
}

const ITEM = /(?:[-+*]|\d{1,9}[.)])(?=[ \t\r]|$)/y;
const BREAK = /([-*_])(?:[ \t]*\1){2,}\s*$/y;
const HEADING = /#{1,6}(?=\s|$)/y;
const FENCE = /(`{3,})[^`]*$|(~{3,})/y;
/** HTML that ends with a certain word, and not with a blank line. */
const HTML: readonly (readonly [RegExp, RegExp])[] = [
  [/<(?:script|pre|style|textarea)(?=[\s>]|$)/iy, /<\/(?:script|pre|style|textarea)>/i],
  [/<!--/y, /-->/],
  [/<\?/y, /\?>/],
  [/<![a-z]/iy, />/],
  [/<!\[CDATA\[/y, /\]\]>/],
];

const found = (pattern: RegExp, line: string, at: number): RegExpExecArray | null => {
  pattern.lastIndex = at;
  return pattern.exec(line);
};

/** The next place that is not white, but not more than `most` columns on. */
function indented(line: string, { at, column }: Place, most = Infinity): Place {
  const end = column + most;
  for (; column < end; at++) {
    const char = line[at];
    if (char === ' ' || char === '\r') column++;
    else if (char === '\t') column += 4 - (column % 4);
    else break;
  }
  return { at, column };
}

/** How a formula ends that begins in this line and goes on in the next: one with `$$` or `\\[`. */
function openMath(line: string): RegExp | undefined {
  if (!line.includes('$$') && !line.includes('\\[')) return undefined;
  const plain = line.replace(/`[^`]*`/g, '');
  if (plain.lastIndexOf('\\[') > plain.lastIndexOf('\\]')) return /\\\]/;
  return plain.split('$$').length % 2 ? undefined : /\$\$/;
}

export class LineReader {
  /** The code or HTML that has not ended. */
  open: Open | undefined;
  private containers: Container[] = [];
  private before: LineKind = 'blank';
  private readonly hasMath: boolean;

  constructor(hasMath = false) {
    this.hasMath = hasMath;
  }

  read(line: string, from: number): Line {
    const margin = indented(line, { at: 0, column: 0 });
    const isBlank = margin.at >= line.length;
    const was = { containers: this.containers, kind: this.before };
    const { place, kept } = this.stay(line, isBlank);
    const told = (kind: LineKind, words: number, more: Partial<Line> = {}): Line => {
      this.before = kind;
      const common = {
        isBlank,
        isIndented: margin.column > 0,
        opens: false,
        goesOn: false,
        isInside: false,
        isNextItem: false,
      };
      return { from, to: from + line.length, kind, words: from + words, ...common, ...more };
    };

    if (this.open && kept >= this.open.depth && !(isBlank && this.open.kind === 'math')) {
      const { kind, end } = this.open;
      const at = indented(line, place, 3).at;
      if (end.test(line.slice(at))) this.open = undefined;
      return kind === 'math' ? told('text', at, { goesOn: true }) : told(kind, at, { isInside: true });
    }
    this.open = undefined;
    if (isBlank) {
      this.containers = this.containers.slice(0, kept);
      return told('blank', line.length);
    }

    this.containers = this.containers.slice(0, kept);
    const start = this.enter(line, place);
    const words = indented(line, start);
    const opens = this.containers.length > kept;
    const kind = this.kindOf(line, start, words, was.kind);
    const begun = this.open as Open | undefined;
    if (begun) begun.from = from + words.at;
    // (Words go on in a quote or an item without its mark: that is a lazy line, and what it lies in stays open.)
    const goesOn = kind === 'text' && !opens && was.kind === 'text';
    if (goesOn) this.containers = was.containers;
    const isItem = (it?: Container) => it?.kind === 'item';
    return told(kind, words.at, { opens, goesOn, isNextItem: isItem(was.containers[0]) && isItem(this.containers[0]) });
  }

  /** How many of the containers this line is still in, and where it goes on behind their marks. */
  private stay(line: string, isBlank: boolean): { place: Place; kept: number } {
    let place: Place = { at: 0, column: 0 };
    let kept = 0;
    for (const container of this.containers) {
      const next = indented(line, place);
      if (container.kind === 'quote') {
        if (line[next.at] !== '>' || next.column - place.column > 3) break;
        place = indented(line, { at: next.at + 1, column: next.column + 1 }, 1);
      } else if (!isBlank) {
        if (next.column - place.column < container.width) break;
        place = indented(line, place, container.width);
      }
      kept++;
    }
    return { place, kept };
  }

  /** Goes into the quotes and items that begin in this line. */
  private enter(line: string, place: Place): Place {
    for (;;) {
      const next = indented(line, place);
      if (next.column - place.column > 3) return place;
      if (line[next.at] === '>') {
        this.containers.push({ kind: 'quote' });
        place = indented(line, { at: next.at + 1, column: next.column + 1 }, 1);
        continue;
      }
      const marker = found(BREAK, line, next.at) ? undefined : found(ITEM, line, next.at)?.[0].length;
      if (!marker) return place;
      const behind = { at: next.at + marker, column: next.column + marker };
      const words = indented(line, behind);
      const gap = words.at >= line.length || words.column - behind.column > 4 ? 1 : words.column - behind.column;
      this.containers.push({ kind: 'item', width: behind.column - place.column + gap });
      place = indented(line, behind, gap);
    }
  }

  private kindOf(line: string, start: Place, { at, column }: Place, before: LineKind): LineKind {
    if (at >= line.length) return 'text';
    if (column - start.column > 3) return before === 'text' ? 'text' : 'indented';
    const char = line[at];
    const math = this.hasMath && openMath(line.slice(at));
    if (math) this.open = { kind: 'math', end: math, depth: this.containers.length, from: 0 };
    if (char === '#') return found(HEADING, line, at) ? 'heading' : 'text';
    if (char === '|') return 'row';
    if (char === '`' || char === '~') {
      const fence = found(FENCE, line, at);
      if (!fence) return 'text';
      const marks = fence[1] ?? fence[2]!;
      this.open = {
        kind: 'fence',
        end: new RegExp(`^${marks[0]}{${marks.length},}\\s*$`),
        depth: this.containers.length,
        from: 0,
      };
      return 'fence';
    }
    if (char === '<') {
      const end = HTML.find(([begin]) => found(begin, line, at))?.[1];
      if (!end) return 'text';
      if (!end.test(line.slice(at))) this.open = { kind: 'html', end, depth: this.containers.length, from: 0 };
      return 'html';
    }
    return found(BREAK, line, at) ? 'break' : 'text';
  }
}

/** All lines of a text, and what is still open at its end. */
export function readLines(text: string, hasMath = false): { lines: Line[]; open: Open | undefined } {
  const reader = new LineReader(hasMath);
  const lines: Line[] = [];
  for (let from = 0; from <= text.length;) {
    const end = text.indexOf('\n', from);
    const to = end === -1 ? text.length : end;
    lines.push(reader.read(text.slice(from, to), from));
    from = to + 1;
  }
  return { lines, open: reader.open };
}
