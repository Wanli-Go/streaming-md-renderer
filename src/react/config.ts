import { createContext, useRef, type ComponentType } from 'react';
import type { CodeBlockProps } from './CodeBlock.tsx';
import type { TailOptions } from './tail.ts';

/** Makes the HTML of code in its colours. Unset, or an unknown language: undefined, and the code is shown plain. */
export type Highlight = (code: string, language: string) => string | undefined;

export interface MathProps {
  /** The formula, in TeX. */
  tex: string;
  /** It has its lines to itself, and does not stand in a sentence. */
  isBlock: boolean;
}

export interface Labels {
  copy: string;
  copied: string;
}

export const ENGLISH: Labels = { copy: 'Copy', copied: 'Copied' };

/** What the parts of a text need, however deep they are in it. */
export interface Config {
  highlight?: Highlight | undefined;
  math?: ComponentType<MathProps> | undefined;
  CodeBlock: ComponentType<CodeBlockProps>;
  labels: Labels;
  onCopyCode: (code: string) => void;
}

export const ConfigContext = createContext<Config | undefined>(undefined);

/** How the block is being written that something is in. Undefined: it is complete. */
export const TailContext = createContext<TailOptions | undefined>(undefined);

type Shallow = object | undefined;

function isSame(a: Shallow, b: Shallow): boolean {
  if (!a || !b) return a === b;
  const keys = Object.keys(a);
  const [left, right] = [a as Record<string, unknown>, b as Record<string, unknown>];
  return keys.length === Object.keys(b).length && keys.every((key) => Object.is(left[key], right[key]));
}

/** The object of before, as long as the new one has the same in it: so `labels={{ … }}` does not draw it all again. */
export function useSame<T extends Shallow>(value: T): T {
  const kept = useRef(value);
  if (!isSame(kept.current, value)) kept.current = value;
  return kept.current;
}
