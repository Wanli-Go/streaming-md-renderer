# Taking part

The most useful thing you can bring is a text that is shown wrongly. [The page](https://wanli-go.github.io/streaming-md-renderer/) makes a link of it ("Link to just this"): put that into an issue, and say what you would like to see there.

If you want to mend it yourself:

1. `npm install`, and `npm run check` before you send it.
2. Begin with a test: the text, and what should come of it. `test/repair.test.ts` has many to copy. If chance could have found it, teach `test/chance.ts` to write such texts.
3. [How it works](docs/HOW-IT-WORKS.md) says where things are. A rule for the end of a text is a function in `src/core/repair/`, and the reader should not have to know the others to follow it.
4. The core has no dependencies, and that is to stay so.
