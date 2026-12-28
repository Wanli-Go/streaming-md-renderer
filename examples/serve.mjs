/**
 * Two small pages that show an answer as it comes: `node examples/serve.mjs`
 *
 * plain.ts has no framework, and markdown-it as its parser. chat.tsx has the React components.
 */
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { answer } from './answer.mjs';

const PORT = Number(process.argv[2]) || 5181;
const here = fileURLToPath(new URL('.', import.meta.url));

const page = (name) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${name}</title>
    <link rel="icon" href="data:," />
    <link rel="stylesheet" href="/${name}.css" />
    <style>
      :root { color-scheme: light dark; font: 16px/1.6 system-ui, sans-serif; }
      body { max-width: 44rem; margin: 3rem auto; padding: 0 1rem; }
    </style>
  </head>
  <body>
    <div id="place"></div>
    <script type="module" src="/${name}.js"></script>
  </body>
</html>`;

const files = new Map([
  [
    '/',
    [`<!doctype html><p><a href="/plain">without a framework</a>, <a href="/chat">with React</a></p>`, 'text/html'],
  ],
  ['/plain', [page('plain'), 'text/html']],
  ['/chat', [page('chat'), 'text/html']],
  ['/plain.css', ['', 'text/css']],
]);
const { outputFiles } = await build({
  entryPoints: [`${here}/plain.ts`, `${here}/chat.tsx`],
  outdir: '/',
  bundle: true,
  write: false,
  format: 'esm',
  jsx: 'automatic',
  loader: { '.woff2': 'dataurl', '.woff': 'empty', '.ttf': 'empty' },
});
for (const { path, text } of outputFiles)
  files.set(path.slice(path.lastIndexOf('/')), [text, path.endsWith('.css') ? 'text/css' : 'text/javascript']);

createServer(async ({ url }, response) => {
  if (url === '/answer') {
    response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
    for await (const piece of answer()) response.write(piece);
    return response.end();
  }
  const [content, type] = files.get(url) ?? [];
  response.writeHead(type ? 200 : 404, { 'content-type': `${type ?? 'text/plain'}; charset=utf-8` });
  return response.end(content);
}).listen(PORT, '127.0.0.1', () => console.log(`http://127.0.0.1:${PORT}/`));
