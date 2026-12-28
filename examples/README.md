# Examples

Build the library first (`npm install && npm run build`), then:

|                              |                                                                                                                                        |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `node examples/terminal.mjs` | An answer in a terminal, with the core alone.                                                                                          |
| `node examples/serve.mjs`    | Two pages, at http://127.0.0.1:5181/: `plain.ts` has no framework, and markdown-it as its parser; `chat.tsx` has the React components. |

The answer is always the same made-up one, and comes in pieces by chance (`answer.mjs`).
