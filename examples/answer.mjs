import { setTimeout as sleep } from 'node:timers/promises';

/** An answer such as a language model writes. */
const ANSWER = `## Two ways to read a file

In **Node.js** the short one is \`readFile\`, and the *careful* one is a stream:

\`\`\`js
import { createReadStream } from 'node:fs';

for await (const piece of createReadStream('large.log')) {
  console.log(piece.length);
}
\`\`\`

| Way | Memory | When |
| --- | --- | --- |
| \`readFile\` | **all of it** | small files |
| a stream | one piece | everything else |

1. Take the first one for anything below 10 MB.
2. See [the guide](https://nodejs.org/en/learn/manipulating-files/reading-files-with-nodejs) for the rest.
`;

/** The answer as it comes over the network: in pieces that care for nothing. */
export async function* answer() {
  for (let at = 0; at < ANSWER.length;) {
    const length = 1 + Math.floor(Math.random() * 9);
    yield ANSWER.slice(at, at + length);
    at += length;
    await sleep(30);
  }
}
