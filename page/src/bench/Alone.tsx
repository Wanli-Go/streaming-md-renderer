import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { Katex } from '../../../src/katex/index.ts';
import { highlight } from '../../../src/prism/index.ts';
import { CodeBlock } from '../../../src/react/index.ts';
import { ConfigContext, ENGLISH } from '../../../src/react/config.ts';
import remarkFormula from '../../../src/react/formula.ts';
import { PARTS } from '../../../src/react/parts.tsx';

const CONFIG = { highlight, math: Katex, labels: ENGLISH, CodeBlock, onCopyCode: () => undefined };
const PLUGINS = [remarkGfm, remarkMath, remarkFormula];

/** What a parser makes of the text as it stands. (It is drawn with the same components, so that only that differs.) */
export function Alone({ text }: { text: string }) {
  return (
    <ConfigContext.Provider value={CONFIG}>
      <div className="smd-root">
        <ReactMarkdown remarkPlugins={PLUGINS} components={PARTS}>
          {text}
        </ReactMarkdown>
      </div>
    </ConfigContext.Provider>
  );
}
