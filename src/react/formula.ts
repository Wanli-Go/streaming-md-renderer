import type { Nodes, Root } from 'mdast';

/** The element that a formula becomes. It has no children: `tex` is all there is to it. */
export const FORMULA = 'smd-formula';

/** Goes after remark-math, which would make code of formulas. Code of the language `math` is a formula, too. */
export default function remarkFormula() {
  return (tree: Root): void => visit(tree);
}

function visit(node: Nodes): void {
  if ('children' in node) node.children.forEach(visit);
  const isBlock = node.type === 'math' || (node.type === 'code' && node.lang === 'math');
  if (!isBlock && node.type !== 'inlineMath') return;
  Object.assign(node, {
    type: isBlock ? 'math' : 'inlineMath',
    data: { hName: FORMULA, hProperties: { tex: node.value, isBlock }, hChildren: [] },
  });
}
