// Turns folders of Markdown into sections of the site. Each folder has a toc.yaml in the format Winter's docs use, so the pages can move there later.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import YAML from 'yaml';

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const slug = (s) => s.toLowerCase().replace(/<[^>]+>|[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');
const CALLOUTS = { NOTE: 'Note', TIP: 'Tip', IMPORTANT: 'Important', WARNING: 'Warning', CAUTION: 'Careful' };

/** Reads a section. Returns its pages in reading order, and a list of anything wrong with it. */
export function readSection({ id, name, dir, edit }) {
  const toc = YAML.parse(readFileSync(join(dir, 'toc.yaml'), 'utf8')), pages = [], problems = [], groups = [];
  const add = (path, title, group) => { const file = join(dir, path + '.md'); if (!existsSync(file)) return problems.push(`${id}: ${path}.md is in toc.yaml but does not exist`); const p = { path, title, group, file, section: id, url: path === toc.rootPage ? `/${id}/` : `/${id}/${path}/`, source: readFileSync(file, 'utf8'), edit: edit && `${edit}/${path}.md` }; pages.push(p); return p; };
  const root = Object.values(toc.sections).some(s => toc.rootPage in s.pages) ? null : add(toc.rootPage, 'Start here', null); if (root) groups.push({ name: null, pages: [root] });
  for (const [group, s] of Object.entries(toc.sections)) groups.push({ name: group, pages: Object.entries(s.pages).map(([path, title]) => add(path, typeof title === 'string' ? title : title.title, group)).filter(Boolean) });
  const listed = new Set(pages.map(p => p.path)), walk = (d) => readdirSync(join(dir, d)).flatMap(f => statSync(join(dir, d, f)).isDirectory() ? walk(posix.join(d, f)) : [posix.join(d, f)]);
  for (const f of walk('')) if (f.endsWith('.md') && !listed.has(f.slice(0, -3))) problems.push(`${id}: ${f} is not in toc.yaml`);
  return { id, name, dir, groups, pages, problems };
}

/** Renders every page of every section, following links between them. */
export function render(sections, known) {
  const problems = sections.flatMap(s => s.problems), all = new Map(sections.flatMap(s => s.pages.map(p => [`${s.id}/${p.path}`, p])));
  for (const p of all.values()) {
    const md = new MarkdownIt({ html: false, linkify: false, typographer: false, highlight: (code, lang) => lang && hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : '' });
    const tokens = md.parse(p.source, {}), used = new Map(); p.headings = []; p.links = [];
    const words = (t) => t.children.filter(c => c.type === 'text' || c.type === 'code_inline').map(c => c.content).join('');
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.type === 'heading_open') {
        const text = words(tokens[i + 1]); let anchor = slug(text); const n = used.get(anchor) || 0; used.set(anchor, n + 1); if (n) anchor += `-${n}`;
        t.attrSet('id', anchor); if (t.tag === 'h1') p.h1 = text; else p.headings.push({ text, anchor, level: +t.tag[1] });
      }
      if (t.type === 'blockquote_open') { const m = tokens[i + 2]?.content?.match(/^\[!(\w+)\]\n?/); if (m && CALLOUTS[m[1]]) { t.attrSet('class', `callout ${m[1].toLowerCase()}`); const inline = tokens[i + 2]; inline.children.splice(0, inline.children[1]?.type === 'softbreak' ? 2 : 1, Object.assign(new t.constructor('html_inline', '', 0), { content: `<b class="kind">${CALLOUTS[m[1]]}</b> ` })); } }
      if (t.type === 'table_open') t.attrSet('class', 'table');
      for (const c of t.children || []) {
        if (c.type === 'link_open') { const href = c.attrGet('href'); if (/^(https?:|mailto:)/.test(href)) continue; const [path, hash] = href.split('#'); let to = path ? path.startsWith('/') ? path : null : p.url;
          if (to === null) { const target = all.get(posix.normalize(posix.join(p.section, dirname(p.path), path)).replace(/\.md$/, '')); if (!target) { problems.push(`${p.section}/${p.path}: link to ${href} goes nowhere`); continue; } to = target.url; }
          c.attrSet('href', to + (hash ? '#' + hash : '')); if (to === p.url && hash) c.attrSet('href', '#' + hash); p.links.push([to.split('?')[0], hash]); }
        if (c.type === 'image' && !c.content.trim()) problems.push(`${p.section}/${p.path}: a picture has no description`);
      }
    }
    if (!p.h1) problems.push(`${p.section}/${p.path}: no title`);
    p.html = md.renderer.render(tokens, md.options, {}).replace(/<table class="table">([\s\S]*?)<\/table>/g, '<div class="scroll" tabindex="0" role="region" aria-label="Table"><table>$1</table></div>').replaceAll('<pre>', '<pre tabindex="0">');
    p.text = tokens.filter(t => t.type === 'inline').map(words).join(' '); p.summary = words(tokens.find((t, i) => t.type === 'inline' && tokens[i - 1]?.type === 'paragraph_open') || { children: [] });
  }
  const urls = new Map([...all.values()].map(p => [p.url, p]));
  for (const p of all.values()) for (const [to, hash] of p.links) { const target = urls.get(to); if (!target && !known.has(to)) problems.push(`${p.section}/${p.path}: link to ${to} goes nowhere`); if (target && hash && ![...target.headings.map(h => h.anchor), slug(target.h1 || '')].includes(hash)) problems.push(`${p.section}/${p.path}: ${to} has no heading #${hash}`); }
  return problems;
}

export function docPage(section, p) {
  const at = section.pages.indexOf(p), before = section.pages[at - 1], after = section.pages[at + 1], heads = p.headings.filter(h => h.level === 2);
  const nav = section.groups.map(g => `${g.name ? `<h2>${esc(g.name)}</h2>` : ''}<ul>${g.pages.map(x => `<li><a href="${x.url}"${x === p ? ' aria-current="page"' : ''}>${esc(x.title)}</a></li>`).join('')}</ul>`).join('');
  return `<div class="docs"><nav class="side" aria-label="${esc(section.name)}"><details id="menu"><summary>${esc(section.name)}: all pages</summary>${nav}</details></nav>
<article><p class="crumbs"><a href="/${section.id}/">${esc(section.name)}</a>${p.group ? ` <span aria-hidden="true">/</span> ${esc(p.group)}` : ''}</p>
${p.html.slice(0, p.html.indexOf('<h2') < 0 ? undefined : p.html.indexOf('<h2'))}
${heads.length > 2 ? `<details class="on-page"><summary>On this page</summary><ul>${heads.map(h => `<li><a href="#${h.anchor}">${esc(h.text)}</a></li>`).join('')}</ul></details>` : ''}
${p.html.indexOf('<h2') < 0 ? '' : p.html.slice(p.html.indexOf('<h2'))}
<p class="page-links"><a href="${p.url}page.md">This page as Markdown</a>${p.edit ? `<a href="${p.edit}">Suggest a change</a>` : ''}</p>
<nav class="turn" aria-label="Next and previous page">${before ? `<a href="${before.url}" rel="prev"><small>Before this</small>${esc(before.title)}</a>` : '<span></span>'}${after ? `<a href="${after.url}" rel="next"><small>Next</small>${esc(after.title)}</a>` : ''}</nav></article></div>`;
}
