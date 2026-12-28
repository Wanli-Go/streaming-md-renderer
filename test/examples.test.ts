import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { stripVTControlCharacters } from 'node:util';
import { build } from 'esbuild';
import { describe, expect, it } from 'vitest';

/** They use the library as it is given out, so it has to be built. (`npm run check` does that first.) */
describe.skipIf(!existsSync('dist'))('the examples', () => {
  it('write an answer into a terminal', () => {
    const seen = stripVTControlCharacters(execFileSync('node', ['examples/terminal.mjs'], { encoding: 'utf8' }));
    expect(seen).toMatch(/^Two ways to read a file\n\nIn Node\.js the short one is readFile/);
    expect(seen).toContain('See the guide (https://nodejs.org/');
  });

  it('can be put together for a browser', async () => {
    const options = { bundle: true, write: false, outdir: '/', format: 'esm', jsx: 'automatic' } as const;
    const { outputFiles } = await build({ ...options, entryPoints: ['examples/plain.ts', 'examples/chat.tsx'] });
    expect(outputFiles.map(({ path }) => path.split('/').pop()).sort()).toEqual(['chat.css', 'chat.js', 'plain.js']);
  });
});
