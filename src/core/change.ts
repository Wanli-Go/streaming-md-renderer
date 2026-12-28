/** What is done to a text is written down, change by change, so that it can be shown, tested, and done again. */

export type Rule =
  | 'half-fence'
  | 'table-head'
  | 'lone-marker'
  | 'open-math'
  | 'open-link'
  | 'open-code'
  | 'fresh-delimiter'
  | 'open-emphasis'
  | 'math-notation'
  | 'money'
  | 'definition';

export interface Change {
  /** Why it was made. */
  rule: Rule;
  /** Where, counted in the text as the changes before this one have left it. */
  at: number;
  /** What was taken away there. */
  cut: string;
  /** What was put in its place. */
  put: string;
}

/** A text that is being worked on. */
export class Draft {
  readonly changes: Change[] = [];
  text: string;

  constructor(text: string) {
    this.text = text;
  }

  change(rule: Rule, from: number, to: number, put = ''): void {
    const cut = this.text.slice(from, to);
    if (cut === put) return;
    this.changes.push({ rule, at: from, cut, put });
    this.text = this.text.slice(0, from) + put + this.text.slice(to);
  }
}

/** Makes the changes in a text, one after the other. */
export function applyChanges(text: string, changes: readonly Change[]): string {
  return changes.reduce((now, { at, cut, put }) => now.slice(0, at) + put + now.slice(at + cut.length), text);
}
