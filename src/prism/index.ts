import Prism from 'prismjs';
import './languages.ts';

/** Other names that models give to a language. */
const ALIASES: Record<string, string> = {
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  ts: 'typescript',
  py: 'python',
  python3: 'python',
  rb: 'ruby',
  rs: 'rust',
  kt: 'kotlin',
  kts: 'kotlin',
  golang: 'go',
  'c++': 'cpp',
  cc: 'cpp',
  hpp: 'cpp',
  h: 'c',
  cs: 'csharp',
  'c#': 'csharp',
  objc: 'objectivec',
  'objective-c': 'objectivec',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  console: 'bash',
  ps: 'powershell',
  ps1: 'powershell',
  yml: 'yaml',
  md: 'markdown',
  html: 'markup',
  xml: 'markup',
  svg: 'markup',
  vue: 'markup',
  jsonc: 'json',
  json5: 'json',
  dockerfile: 'docker',
  tex: 'latex',
  make: 'makefile',
  patch: 'diff',
};

/** The name that Prism has for what stands behind a fence: "TypeScript", `py`, `c++`, `ts title="x"`. */
export function grammarOf(info: string): string | undefined {
  const name = info.trim().split(/\s+/)[0]!.toLowerCase();
  const grammar = ALIASES[name] ?? name;
  // (Prism keeps some of its functions there, too.)
  return typeof Prism.languages[grammar] === 'object' && Object.hasOwn(Prism.languages, grammar) ? grammar : undefined;
}

/** The HTML of code in its colours, or undefined if nobody knows its language. */
export function highlight(code: string, language: string): string | undefined {
  const grammar = grammarOf(language);
  return grammar && Prism.highlight(code, Prism.languages[grammar]!, grammar);
}
