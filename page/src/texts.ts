/** Texts to begin with. `at`: a place in them where something is to be seen. */
export interface Example {
  name: string;
  text: string;
  at: string;
}

const answer = `## Why closures work

A closure is a function that **remembers the *place* where it was made**. It keeps the variables of that place, even when it is called somewhere else. See [the guide on MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures) for more.

- each call makes a **new** place
- \`count\` lives as long as somebody can reach it
  1. nobody else can change it
  2. it costs nothing until then

\`\`\`js
function counter() {
  let count = 0;
  return () => ++count;
}
\`\`\`

| What | Lives in | Seen by |
| --- | --- | --- |
| \`count\` | the closure | **one** function |
| a global | the page | all of them |

If each of \\(n\\) counters keeps \\(k\\) values, that makes

\\[
M(n) = \\sum_{i=1}^{n} k_i
\\]

values in memory, which costs less than the $5 or $10 that you were asking about.
`;

const formulas = `The roots of \\(ax^2 + bx + c\\) are

\\[
x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}
\\]

and with $a = 1$ that is $-\\frac{b}{2} \\pm \\dots$ and so on. A calculator that can do this costs $15, or $9.50 used, and \`$HOME\` is no formula either.
`;

const chinese = `**重点：**闭包会“记住”它被创建时的环境。

1. **变量不会丢失。**每次调用都有自己的 \`count\`；
2. 价格约为 ~5 元，时间约 3~5 天；
3. 详见[**中文文档**](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Closures)。

| 名称 | 说明 |
| --- | --- |
| 闭包 | **函数**<br>加上环境 |
`;

const code = `Put this into \`~/.zshrc\`:

1. first the function

   \`\`\`bash
   greet() {
     echo "Hello, \${1:-\`whoami\`}"
   }
   \`\`\`

2. then \`\`a \` in code\`\`, and call it:

~~~js
const all = \`**not bold** [no link](\${here}) $5\`;
~~~
`;

const hard = `**Bold with *both*, then \`co*de\`, and [a **link** in it](https://example.org/w/Bracket_(mathematics))**, but 2 * 3 * 4 and snake_case_names stay.

> A quote with a list:
>
> - [x] done
> - [ ] ~~never~~ later
>   - ***deep*** down

![a picture that nobody can load](https://example.org/cat.png) *The end.*
`;

export const EXAMPLES: Example[] = [
  { name: 'An answer', text: answer, at: '| What | Lives in | Se' },
  { name: 'Formulas and prices', text: formulas, at: 'x = \\frac{-b \\pm' },
  { name: '中文', text: chinese, at: '3. 详见[**中文' },
  { name: 'Code', text: code, at: 'then ``a ` in' },
  { name: 'Hard ones', text: hard, at: 'then `co*d' },
];

/** The text of the part on pieces. */
export const SHORT = `## A closure

It **remembers the *place*** where it was made, and its \`count\`.

- each call makes a new one
- nobody else can see it

\`\`\`js
// call *it* again
count++;
\`\`\`
`;
