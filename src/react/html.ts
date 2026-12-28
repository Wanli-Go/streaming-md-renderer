import type { Nodes, Root } from 'mdast';
import type { Processor } from 'unified';
import type {} from 'remark-parse'; // its types say what a processor's `micromarkExtensions` are

/**
 * HTML in a text is shown as the words that it is written with, but for `<br>`: that is the only way to have a line
 * break in the cell of a table, and models use it.
 *
 * So there are no blocks of HTML, in which nothing would be read as Markdown up to the next blank line.
 */
export default function remarkHtml(this: Processor) {
  (this.data().micromarkExtensions ??= []).push({ disable: { null: ['htmlFlow'] } });
  return (tree: Root): void => visit(tree);
}

function visit(node: Nodes): void {
  if ('children' in node) node.children.forEach(visit);
  if (node.type === 'html' && /^<br\s*\/?>$/i.test(node.value))
    Object.assign(node, { type: 'break', value: undefined });
}
