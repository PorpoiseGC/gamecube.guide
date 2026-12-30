// Draws a folder tree, written as text with ├── and └── in the Markdown, as a list with folders that open and close. GitHub shows the same text as it is.
import { icon } from './icons.mjs';

const INDENT = 24, ICON = 46, LETTER = 8.1, WIDTHS = [200, 260, 330, 400]; // pixels. The classes in site.css have the same numbers, because the site allows no style attributes.
export const isTree = (code) => /^[│ ]*[├└]── /m.test(code);

/** Takes the code as HTML, as the Markdown renderer writes it. A name that ends with a slash or has something below it is a folder. The note after it may start with #. */
export function tree(code) {
  const rows = code.trimEnd().split('\n').filter(l => l.trim()).map(line => {
    const [, lead, name, note = ''] = line.match(/^((?:[│├└─\u00a0 ]{4})*)(\S+)(?:\s+(?:#\s+)?(.*))?$/) || (() => { throw new Error(`Not a line of a folder tree: ${line}`); })();
    return { depth: lead.length / 4, name, note, inside: [] };
  });
  const top = [], open = [];
  for (const row of rows) { open.length = row.depth; if (row.depth && !open.at(-1)) throw new Error(`Nothing is above ${row.name} in the folder tree`); (row.depth ? open.at(-1).inside : top).push(row); open[row.depth] = row; }
  const needed = Math.max(...rows.map(r => r.depth * INDENT + ICON + r.name.length * LETTER)) + 20, width = WIDTHS.find(w => w >= needed) || WIDTHS.at(-1);
  const list = (items) => `<ul>${items.map(r => {
    const folder = r.inside.length || r.name.endsWith('/'), words = `<span class="name">${folder ? icon('folder', 'dir') : icon('file')}<code>${r.name}</code></span>${r.note ? `<span class="note">${r.note}</span>` : ''}`;
    return `<li>${r.inside.length ? `<details open><summary class="row">${icon('chevron')}${words}</summary>${list(r.inside)}</details>` : `<div class="row">${words}</div>`}</li>`;
  }).join('')}</ul>`;
  return `<div class="tree names-${width}">${list(top)}</div>`;
}
