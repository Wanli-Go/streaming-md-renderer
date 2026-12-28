import type { Element, ElementContent } from 'hast';
import { useContext, type ComponentPropsWithoutRef } from 'react';
import type { Components, ExtraProps } from 'react-markdown';
import { ConfigContext, TailContext } from './config.ts';
import { FORMULA } from './formula.ts';

type Props<Tag extends 'a' | 'img' | 'pre' | 'table'> = ComponentPropsWithoutRef<Tag> & ExtraProps;

const textOf = (node: ElementContent): string =>
  node.type === 'text' ? node.value : node.type === 'element' ? node.children.map(textOf).join('') : '';

/** A place in the page stays in the page (footnotes); everything else opens a tab of its own. */
function Link({ node: _, ...props }: Props<'a'>) {
  return props.href?.startsWith('#') ? <a {...props} /> : <a {...props} target="_blank" rel="noopener noreferrer" />;
}

/** (Where the address was not safe there is none, and the words that stand for the picture are shown.) */
function Picture({ node: _, ...props }: Props<'img'>) {
  return props.src ? <img {...props} /> : props.alt;
}

/** (A table that is too wide is moved inside of its frame, and not the page.) */
function Table({ node: _, ...props }: Props<'table'>) {
  return (
    <div className="smd-table-wrap">
      <table {...props} />
    </div>
  );
}

/** A code block. */
function Pre({ node }: Props<'pre'>) {
  const { CodeBlock, highlight, labels, onCopyCode } = useContext(ConfigContext)!;
  const tail = useContext(TailContext);
  const code = node?.children.find((it): it is Element => it.type === 'element');
  const names = Array.isArray(code?.properties.className) ? code.properties.className.map(String) : [];
  return (
    <CodeBlock
      code={code ? textOf(code).replace(/\n$/, '') : ''}
      language={names.find((it) => it.startsWith('language-'))?.slice('language-'.length)}
      streaming={!!node?.properties.dataOpen}
      animate={!!tail?.animate}
      caret={!!tail?.caret}
      highlight={highlight}
      labels={labels}
      onCopy={onCopyCode}
    />
  );
}

/** (It is only there where somebody has said how formulas are drawn.) */
function Formula({ node }: ExtraProps) {
  const { math: Math } = useContext(ConfigContext)!;
  const { tex, isBlock } = node!.properties;
  return Math && <Math tex={String(tex)} isBlock={!!isBlock} />;
}

export const PARTS: Components = { a: Link, img: Picture, table: Table, pre: Pre, ...{ [FORMULA]: Formula } };
