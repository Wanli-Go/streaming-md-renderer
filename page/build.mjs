/**
 * Builds the page into `site/`: plain files, which work opened from a folder and from any web server.
 *
 *     node page/build.mjs                 once
 *     node page/build.mjs --serve 5180    and again with every change, at that port
 */
import { cp, mkdir, readFile, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, context } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url));
const site = `${here}/../site`;

/** KaTeX names three files for each of its fonts. All browsers that this page works in take the first one. */
const oneFontEach = {
  name: 'one-font-each',
  setup({ onLoad }) {
    onLoad({ filter: /katex\.min\.css$/ }, async ({ path }) => ({
      contents: (await readFile(path, 'utf8')).replace(/,url\([^)]*\.(?:woff|ttf)\) format\("\w+"\)/g, ''),
      loader: 'css',
    }));
  },
};

const options = {
  // (Not as a module: a browser would not load one from a folder.)
  entryPoints: { page: `${here}/src/main.tsx`, look: `${here}/src/look.css` },
  entryNames: 'page',
  assetNames: 'fonts/[name]',
  outdir: site,
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['chrome123', 'firefox120', 'safari17.5'],
  jsx: 'automatic',
  loader: { '.woff2': 'file' },
  define: { 'process.env.NODE_ENV': '"production"' },
  // (`package.json` says of `dist` which files have to run although nothing is taken from them. This is `src`.)
  ignoreAnnotations: true,
  legalComments: 'linked',
  plugins: [oneFontEach],
};

await rm(site, { recursive: true, force: true });
await mkdir(site, { recursive: true });
await cp(`${here}/index.html`, `${site}/index.html`);
const port = process.argv[process.argv.indexOf('--serve') + 1];
if (process.argv.includes('--serve')) {
  const running = await context(options);
  await running.watch();
  await running.serve({ servedir: site, port: Number(port) || 5180, host: '127.0.0.1' });
  console.log(`http://127.0.0.1:${Number(port) || 5180}/`);
} else {
  await build(options);
}
