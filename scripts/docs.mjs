// Turns folders of Markdown into sections of the site. Each folder has a toc.yaml in the format Winter's docs use, so the pages can move there later.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import YAML from 'yaml';
import { icon } from './icons.mjs';
import { isTree, tree } from './tree.mjs';
import { findCalls, linkCalls } from './calls.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const slug = (s) => s.toLowerCase().replace(/<[^>]+>|[^\p{L}\p{N}_\s-]/gu, '').trim().replace(/\s+/g, '-');
const CALLOUTS = { NOTE: ['Note', 'issue'], TIP: ['Tip', 'check'], IMPORTANT: ['Important', 'issue'], WARNING: ['Warning', 'issue'], CAUTION: ['Careful', 'shield'] };
const LANGUAGES = { c: 'C', sh: 'Terminal', bash: 'Terminal', rust: 'Rust', blade: 'View', python: 'Python', toml: 'TOML', yaml: 'YAML', make: 'Makefile', text: 'Text', diff: 'Changes' };
const SITE = 'https://gamecube.guide';
const out = '<svg class="out" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1h6v6M9 1 1 9" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span class="sr"> (opens in a new tab)</span>';
/** Marks links in a finished page that leave the site: they open in a new tab, and say so. */
export const outward = (html) => html.replace(/<a href="(https?:\/\/[^"]+)"([^>]*)>([\s\S]*?)<\/a>/g, (all, href, rest, text) => href.startsWith(SITE) || rest.includes('target=') ? all : `<a href="${href}"${rest} target="_blank" rel="noopener">${text}${text.includes('<svg') ? '<span class="sr"> (opens in a new tab)</span>' : out}</a>`);

const colour = (code, name) => { const lang = name === 'blade' ? 'html' : name; return lang && hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : ''; };
/** A framed piece of code, for the pages that are not Markdown. */
export const codeBlock = (lang, code) => `<div class="code"><div class="code-top"><span>${LANGUAGES[lang] || lang}</span></div><pre tabindex="0"><code>${colour(code, lang) || esc(code)}</code></pre></div>`;

/** The repo that a file of a project comes from: its own, or one of those with its sample programs. */
export const homeOf = (project, file) => project.samples?.find(s => file.startsWith(s.folder)) || project;

/** The path of a file in its own repo. A sample with a whole repo to itself has `whole`, and its files lie in `folder` only here. */
export const pathAtHome = (project, file) => { const home = homeOf(project, file); return home.whole ? file.slice(home.folder.length) : file; };

/** The size of a picture, from the first bytes of a PNG or of a WebP without transparency. */
export const sizeOf = (file) => { const d = readFileSync(file); return file.endsWith('.png') ? [d.readUInt32BE(16), d.readUInt32BE(20)] : d.toString('latin1', 12, 16) === 'VP8 ' ? [d.readUInt16LE(26) & 0x3fff, d.readUInt16LE(28) & 0x3fff] : null; };

/** Reads a section. Returns its pages in reading order, and a list of anything wrong with it. */
export function readSection({ id, name, icon, dir, edit, project, toc: tocFile = join(dir, 'toc.yaml') }) {
  const toc = YAML.parse(readFileSync(tocFile, 'utf8')), pages = [], problems = [], groups = [];
  const add = (path, title, group) => { const inRepo = toc.files?.[path] || (project ? `docs/${path}.md` : `${path}.md`), file = join(dir, inRepo); if (!existsSync(file)) return problems.push(`${id}: ${path}.md is in toc.yaml but does not exist`); const p = { path, title, group, file, section: id, url: path === toc.rootPage ? `/${id}/` : `/${id}/${path}/`, inRepo, project, markdown: `/${id}/${path}.md`, source: readFileSync(file, 'utf8'), edit: edit && `${project && homeOf(project, inRepo) !== project ? `${homeOf(project, inRepo).repo}/edit/main` : edit}/${project ? pathAtHome(project, inRepo) : inRepo}` };
    p.source = p.source.replace(/^<picture>[\s\S]*?<\/picture>\n+/, ''); // the logo on top of a README: every page here has one already
    if (toc.headings?.[path]) p.source = p.source.replace(/^# .*/, `# ${toc.headings[path]}`); p.source = p.source.replace(/^(```\w+),\S*$/gm, '$1');
    const made = p.source.match(/^<!-- Made by (\S+)(?: from (https:\S+))?[^>]*-->\n+/); if (made) { p.source = p.source.slice(made[0].length); p.made = p.source.match(/^Made from \[`([^`]+)`\]/m)?.[1] || made[1]; if (edit) p.edit = made[2] || `${edit}/${p.made}`; } // made from code, so that is the place to change it
    pages.push(p); return p; };
  const root = Object.values(toc.sections).some(s => toc.rootPage in s.pages) ? null : add(toc.rootPage, 'Start here', null); if (root) groups.push({ name: null, pages: [root] });
  for (const [group, s] of Object.entries(toc.sections)) groups.push({ name: group, folded: s.folded, side: s.side, pages: Object.entries(s.pages).map(([path, title]) => add(path, typeof title === 'string' ? title : title.title, group)).filter(Boolean) });
  const listed = new Set([...pages.map(p => p.inRepo), ...(toc.leaveOut || []).map(f => `docs/${f}.md`)]), walk = (d) => readdirSync(join(dir, d)).flatMap(f => statSync(join(dir, d, f)).isDirectory() ? walk(posix.join(d, f)) : [posix.join(d, f)]);
  for (const f of walk(project ? 'docs' : '')) if (f.endsWith('.md') && !listed.has(f)) problems.push(`${id}: ${f} is not in toc.yaml`);
  return { id, name, icon, dir, groups, pages, problems, project };
}

/** The only HTML that a page may contain: a line break in a table, and an old name for a place, which keeps links to a renamed heading working. */
const allowedHtml = (state, silent) => { const m = state.src.slice(state.pos).match(/^(?:<br>|<a id="([\w-]+)"><\/a>)/); if (!m) return false; if (!silent) { const t = state.push('html_inline', '', 0); t.content = m[0]; t.meta = { id: m[1] }; } state.pos += m[0].length; return true; };

/** Renders every page of every section, following links between them. */
export function render(sections, known) {
  const problems = sections.flatMap(s => s.problems), all = new Map(sections.flatMap(s => s.pages.map(p => [`${s.id}/${p.inRepo}`, p]))), urls = new Map([...all.values()].map(p => [p.url, p]));
  for (const p of all.values()) {
    const md = new MarkdownIt({ html: false, linkify: false, typographer: false, highlight: colour }); md.inline.ruler.before('html_inline', 'allowed_html', allowedHtml);
    const tokens = md.parse(p.source, {}), used = new Map(), whole = new Map(); p.h1 = ''; p.headings = []; p.places = []; p.links = []; p.pictures = [];
    const words = (t) => t.children.filter(c => c.type === 'text' || c.type === 'code_inline').map(c => c.content).join('');
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      for (const c of t.children || []) if (c.meta?.id) p.places.push(c.meta.id);
      if (t.type === 'inline' && t.children.length && t.children.every(c => c.meta?.id || c.type === 'softbreak') && tokens[i - 1].type === 'paragraph_open') tokens[i - 1].hidden = tokens[i + 1].hidden = true; // no empty paragraph around it
      if (t.type === 'heading_open') {
        const text = words(tokens[i + 1]); let anchor = slug(text); const n = used.get(anchor) || 0; used.set(anchor, n + 1); if (n) anchor += `-${n}`;
        if (t.tag === 'h1' && p.h1) t.tag = tokens[i + 2].tag = 'h2'; // a page has one title
        t.attrSet('id', anchor); if (t.tag === 'h1') p.h1 = text; else p.headings.push({ text, anchor, level: +t.tag[1] });
      }
      if (t.type === 'blockquote_open') { const m = tokens[i + 2]?.content?.match(/^\[!(\w+)\]\n?/); if (m && CALLOUTS[m[1]]) { t.attrSet('class', `callout ${m[1].toLowerCase()}`); const inline = tokens[i + 2]; inline.children.splice(0, inline.children[1]?.type === 'softbreak' ? 2 : 1, Object.assign(new t.constructor('html_inline', '', 0), { content: `${icon(CALLOUTS[m[1]][1])}<b class="kind">${CALLOUTS[m[1]][0]}</b> ` })); } }
      if (t.type === 'table_open') t.attrSet('class', 'table');
      for (const c of t.children || []) {
        if (c.type === 'link_open') { let href = c.attrGet('href'); const s = p.project?.samples?.find(s => s.whole ? href === s.repo : `${href}/`.startsWith(`${s.repo}/tree/main/${s.folder}`)), sample = s && all.get(`${p.section}/${s.whole ? s.folder : `${href.slice(`${s.repo}/tree/main/`.length)}/`}README.md`); if (sample) { whole.set(href, SITE + sample.markdown); c.attrSet('href', sample.url); p.links.push([sample.url]); continue; } // the samples have pages here
          if (/^(https?:|mailto:)/.test(href)) continue; const [path, hash] = href.split('#'); let to = path ? path.startsWith('/') ? path : null : p.url;
          if (to === null) { const at = posix.join(dirname(p.inRepo), path), target = all.get(`${p.section}/${at}`) || all.get(`${p.section}/${at}.md`); if (!target && p.project) { // a file of the project that is not a page here
              const own = homeOf(p.project, p.inRepo), home = own === p.project ? homeOf(p.project, at) : own, file = `${home.repo}/${/\.\w+$/.test(at) ? 'blob' : 'tree'}/${home.commit}/${pathAtHome(p.project, at)}`; whole.set(href, file); c.attrSet('href', file); continue; }
            if (!target) { problems.push(`${p.section}/${p.path}: link to ${href} goes nowhere`); continue; } to = target.url; }
          whole.set(href, SITE + (urls.get(to)?.markdown || to) + (hash ? '#' + hash : '')); c.attrSet('href', to + (hash ? '#' + hash : '')); if (to === p.url && hash) c.attrSet('href', '#' + hash); p.links.push([to.split('?')[0], hash]); }
        if (c.type === 'image' && !c.content.trim()) problems.push(`${p.section}/${p.path}: a picture has no description`);
        if (c.type === 'image' && p.project && !/^(https?:|\/)/.test(c.attrGet('src'))) { const src = c.attrGet('src'), at = posix.join(dirname(p.inRepo), src), file = join(p.project.dir, at); if (!existsSync(file)) { problems.push(`${p.section}/${p.path}: there is no picture ${src}`); continue; }
          const to = `/pictures/${p.project.id}/${at}`, size = /\.(png|webp)$/.test(at) && sizeOf(file); c.attrSet('src', to); if (size) { c.attrSet('width', size[0]); c.attrSet('height', size[1]); } c.attrSet('loading', 'lazy'); p.pictures.push([file, to]); whole.set(src, SITE + to); }
      }
    }
    if (!p.h1) problems.push(`${p.section}/${p.path}: no title`);
    findCalls(tokens); const fences = tokens.filter(t => t.type === 'fence'), names = fences.map(t => { const language = t.info.trim().split(' ')[0]; return LANGUAGES[language] || language || 'Text'; }); let n = 0;
    p.html = outward(md.renderer.render(tokens, md.options, {})).replaceAll(`<a href="${SITE}/`, '<a href="/').replace(/<thead>\s*<tr>(?:\s*<th[^>]*><\/th>)+\s*<\/tr>\s*<\/thead>\s*/g, '').replace(/<table class="table">([\s\S]*?)<\/table>/g, '<div class="scroll" tabindex="0" role="region" aria-label="Table"><table>$1</table></div>').replace(/<pre>[\s\S]*?<\/pre>/g, (pre) => { const name = names[n], { calls } = fences[n++]; return isTree(pre.replace(/<[^>]+>/g, '')) ? tree(pre.replace(/<[^>]+>/g, '')) : `<div class="code"><div class="code-top"><span>${esc(name)}</span></div>${linkCalls(pre, calls).replace('<pre>', '<pre tabindex="0">')}</div>`; })
      .replace(/(<h[23] id="([^"]+)">)([\s\S]*?)(<\/h[23]>)/g, (_, open, id, text, close) => `${open}${text}<a class="anchor" href="#${id}" aria-label="Link to this part" tabindex="-1">#</a>${close}`);
    // A film in media/, named after the page, takes the place of the page's first picture.
    const film = p.project && existsSync(join(p.project.media, `${p.path}.mp4`)); if (film) p.html = p.html.replace(/<p><img src="[^"]*" alt="([^"]*)"[^>]*><\/p>/, (_, alt) => `<div class="film-box"><video class="film" src="/pictures/${p.project.id}/${p.path}.mp4" poster="/pictures/${p.project.id}/${p.path}.webp" width="640" height="480" controls${readFileSync(join(p.project.media, `${p.path}.mp4`)).includes('smhd') ? '' : ' muted'} loop playsinline preload="metadata" aria-label="${alt}"></video></div>`);
    p.plain = p.source.split(/(```[\s\S]*?```)/).map((part, i) => i % 2 ? part : part.replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, (all, text, href) => !whole.has(href) ? all : whole.get(href) ? `[${text}](${whole.get(href)})` : text)).join(''); // what a program reads: the same text, with whole addresses
    if (p.project) { const { note, version, commit, date } = p.project, says = `${note} These pages describe version ${version || commit.slice(0, 7)}, of ${date}.`; p.plain = p.plain.replace(/^(# .*\n)/, (_, h) => `${h}\n> ${says}\n`); p.note = `<p class="early">${icon('flask')}<span>${md.renderInline(says)}</span></p>`; }
    p.text = tokens.filter((t, i) => t.type === 'inline' && tokens[i - 1].tag !== 'h1').map(words).join(' '); p.summary = words(tokens.find((t, i) => t.type === 'inline' && tokens[i - 1]?.type === 'paragraph_open' && !tokens[i - 1].hidden) || { children: [] });
  }
  for (const p of all.values()) for (const [to, hash] of p.links) { const target = urls.get(to); if (!target && !known.has(to)) problems.push(`${p.section}/${p.path}: link to ${to} goes nowhere`); if (target && hash && ![...target.headings.map(h => h.anchor), ...target.places, slug(target.h1 || '')].includes(hash)) problems.push(`${p.section}/${p.path}: ${to} has no heading #${hash}`); }
  return problems;
}

/** The menu of a section: a switch, then the pages in groups. The Guide and the Handbook switch between each other. A project switches between its docs and the groups that have `side` in toc.yaml, if there are any. */
const menu = (sections, section, p) => { const asides = [...new Set(section.groups.map(g => g.side).filter(Boolean))], here = section.groups.find(g => g.pages.includes(p))?.side, shown = section.groups.filter(g => g.side === here);
  const library = section.project?.library, sides = !section.project ? sections.filter(s => !s.project).map(s => [`/${s.id}/`, s.icon, s.name, s === section]) : asides.length ? [[`/${section.id}/`, 'book', 'Docs', !here], ...asides.map(side => [section.groups.find(g => g.side === side).pages[0].url, side === 'Releases' ? 'tag' : 'code', side, side === here])] : [];
  return `${sides.length ? `<nav class="switch" aria-label="Sections">${sides.map(([url, sign, name, isHere]) => `<a href="${url}"${isHere ? ' aria-current="true"' : ''}>${icon(sign)}${esc(name)}</a>`).join('')}</nav>` : ''}${section.project && !library ? `<a class="side-home" href="/${section.project.id}/">${icon('left')}About ${esc(section.name)}</a>` : ''}
<nav aria-label="${esc(section.name)} pages">${shown.map(g => { const list = `<ul>${g.pages.map(x => `<li><a href="${x.url}"${x === p ? ' aria-current="page"' : ''}>${esc(x.title)}</a></li>`).join('')}</ul>`; return g.name ? `<details class="side-group"${g.folded && !g.pages.includes(p) ? '' : ' open'}><summary>${esc(g.name)}${icon('chevron')}</summary>${list}</details>` : `<div class="side-group">${list.replace('<ul>', '<ul class="root">')}</div>`; }).join('')}</nav>`; };

export function docPage(sections, section, p) {
  const at = section.pages.indexOf(p), before = section.pages[at - 1], after = section.pages[at + 1], heads = p.headings.filter(h => h.level < 4), root = section.pages[0], first = p.html.indexOf('<h2'), cut = first < 0 ? p.html.length : first;
  const list = heads.map(h => `<li${h.level > 2 ? ' class="deeper"' : ''}><a href="#${h.anchor}">${esc(h.text)}</a></li>`).join(''), show = heads.length > 1, crumbs = [['Home', '/'], ...(section.project && !section.project.library ? [[section.name, `/${section.project.id}/`]] : []), [section.project && !section.project.library ? 'Docs' : section.name, p === root ? null : `/${section.id}/`], ...(p === root ? [] : [...(p.group ? [[p.group]] : []), [p.title]])];
  const release = section.project?.library && /^releases(\/|$)/.test(p.path) ? p.path === 'releases' ? ' releases' : ' release' : '';
  const edit = (cls, text = release ? 'View on GitHub' : p.made ? 'Edit the source' : 'Edit this page') => p.edit ? `<a class="${cls}" href="${p.edit}" target="_blank" rel="noopener">${icon(release ? 'tag' : 'edit')}<span>${text}</span><span class="sr"> on GitHub (opens in a new tab)</span></a>` : '';
  const issue = `https://github.com/PorpoiseGC/gamecube.guide/issues/new?title=${encodeURIComponent(`${section.name}: ${p.title}`)}`;
  return { menu: menu(sections, section, p), crumbs, body: `<div class="sheet"><div class="sheet-top"><nav class="crumbs" aria-label="Where you are"><ol>${crumbs.map(([name, url], i) => `<li${!url && i < crumbs.length - 1 ? ' class="group"' : ''}>${url ? `<a href="${url}">${esc(name)}</a>` : `<span${i === crumbs.length - 1 ? ' aria-current="page"' : ''}>${esc(name)}</span>`}</li>`).join('')}</ol></nav>
<div class="tools"><button type="button" class="tool" data-copy="${p.markdown}" hidden>${icon('copy', 'todo')}${icon('check', 'done')}<span>Copy page</span></button><a class="tool md" href="${p.markdown}">${icon('file')}<span>Markdown</span></a>${edit('tool edit')}</div></div>
<div class="sheet-body${show ? '' : ' single'}"><main id="main"><article class="prose${release}">${p.note || ''}${p.html.slice(0, cut)}
${show ? `<details class="toc-small"><summary>On this page</summary><ul>${list}</ul></details>` : ''}${p.html.slice(cut)}</article>
<div class="page-end">${edit('')}<a href="${issue}" target="_blank" rel="noopener">${icon('issue')}Report a problem<span class="sr"> on GitHub (opens in a new tab)</span></a><a href="${p.markdown}">${icon('file')}Read as Markdown</a></div>
<nav class="turn" aria-label="Next and previous page">${before ? `<a href="${before.url}" rel="prev"><small>${icon('left')}Previous</small>${esc(before.title)}</a>` : ''}${after ? `<a href="${after.url}" rel="next"><small>Next${icon('right')}</small>${esc(after.title)}</a>` : ''}</nav></main>
${show ? `<aside class="toc" aria-labelledby="toc-title"><h2 id="toc-title">On this page</h2><ul>${list}</ul><div class="toc-more">${edit('')}<a href="${issue}" target="_blank" rel="noopener">${icon('issue')}Report a problem<span class="sr"> on GitHub (opens in a new tab)</span></a></div></aside>` : ''}</div>` };
}
