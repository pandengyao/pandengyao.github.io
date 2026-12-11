// Small HTML touches for notes rendered from ai-garden:
// - the metadata list under the title gets a class so it can be styled as a compact block
// - an image paragraph followed by an italic-only paragraph becomes <figure> + <figcaption>
// - tables get a scroll wrapper; external links open in a new tab

import { visit } from 'unist-util-visit';

const isWhitespace = (node) => node.type === 'text' && !node.value.trim();
const significant = (children) => children.filter((c) => !isWhitespace(c));
const el = (tagName, properties, children = []) => ({ type: 'element', tagName, properties, children });

export default function rehypeNote() {
  return (tree) => {
    // 1. metadata list: the first element of the document, when it is a <ul>
    const first = tree.children.find((c) => c.type === 'element');
    if (first && first.tagName === 'ul') {
      first.properties.className = [...(first.properties.className || []), 'note-meta'];
    }

    visit(tree, 'element', (node, index, parent) => {
      if (!parent || index === undefined) return;

      // 2. figures
      if (node.tagName === 'p') {
        const kids = significant(node.children);
        if (kids.length === 1 && kids[0].type === 'element' && kids[0].tagName === 'img') {
          const figure = el('figure', {}, [kids[0]]);
          let j = index + 1;
          while (parent.children[j] && isWhitespace(parent.children[j])) j++;
          const next = parent.children[j];
          if (next?.type === 'element' && next.tagName === 'p') {
            const nk = significant(next.children);
            if (nk.length === 1 && nk[0].type === 'element' && nk[0].tagName === 'em') {
              figure.children.push(el('figcaption', {}, nk[0].children));
              parent.children.splice(index + 1, j - index);
            }
          }
          parent.children[index] = figure;
          return;
        }
      }

      // 3. tables scroll sideways instead of breaking the layout
      if (node.tagName === 'table' && !(parent.type === 'element' && parent.properties?.className?.includes('table-wrap'))) {
        parent.children[index] = el('div', { className: ['table-wrap'] }, [node]);
        return;
      }

      // 4. external links
      if (node.tagName === 'a' && typeof node.properties.href === 'string' && /^https?:\/\//.test(node.properties.href)) {
        if (!node.properties.href.startsWith('https://pandengyao.github.io/')) {
          node.properties.target = '_blank';
          node.properties.rel = ['noopener'];
        }
      }
    });
  };
}
