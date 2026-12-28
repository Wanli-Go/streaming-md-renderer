import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Bench } from './bench/Bench.tsx';
import { Cost } from './cost/Cost.tsx';
import { Once } from './once/Once.tsx';
import { Pieces } from './pieces/Pieces.tsx';
import { usePlace } from './place.ts';

const REPOSITORY = 'https://github.com/Wanli-Go/streaming-md-renderer';

function Page() {
  const [place, setPlace] = usePlace();
  return (
    <main>
      <header>
        <h1>Half a text, shown well</h1>
        <p>
          A language model writes its answer in Markdown, a few characters at a time, and one wants to read along. But
          half a text is mostly not proper Markdown: a word is bold only when its second <code>**</code> has come, and a
          table is a table only from its second line on. What should one show until then?
        </p>
        <p>
          Below you can stop a text at any character, and see what a parser makes of it. Beside it is what{' '}
          <a href={REPOSITORY}>streaming-md-renderer</a> shows, and what it did to get there.
        </p>
      </header>
      <Bench place={place} onPlace={setPlace} />
      <p className="dare">
        The red marks are the places where one would see something that is gone again a moment later. The second line
        should never have one. If you find a text that puts one there,{' '}
        <a href={`${REPOSITORY}/issues`}>I would like to know</a>: “Link to just this” makes a link that has your text
        in it.
      </p>
      <Pieces />
      <Cost place={place} />
      <Once />
      <section>
        <h2>To write such a thing yourself</h2>
        <p>
          There is <a href={`${REPOSITORY}/blob/main/docs/HOW-IT-WORKS.md`}>a guide</a> that goes through all of this in
          the order in which one needs it, with the places in the code. The code is short, and has one idea in each
          file. And if you only want to use it:
        </p>
        <pre className="install">npm install streaming-md-renderer</pre>
      </section>
    </main>
  );
}

createRoot(document.getElementById('page')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);
