// Writes the finished site to dist/. Pages work without JavaScript; the card tool is added on top.
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codeBlock, docPage, outward, readSection, render, sizeOf } from './docs.mjs';
import { icon } from './icons.mjs';
import { fromLinks, inMarkdown, inPage, ready } from './videos.mjs';
import { recipe, QUESTIONS, DEFAULTS, applies } from '../src/card/recipes.js';

const root = fileURLToPath(new URL('..', import.meta.url)), dist = join(root, 'dist'), files = join(root, '.cache/files');
if (!existsSync(files)) { console.error('Run "npm run fetch" first. It downloads the programs that go on the cards.'); process.exit(1); }
const sources = JSON.parse(readFileSync(join(root, 'data/sources.json')));
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kb = (n) => n < 1024 ? `${n} bytes` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`;
const write = (path, text) => { const to = join(dist, path); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, text); };

rmSync(dist, { recursive: true, force: true }); mkdirSync(dist, { recursive: true });
cpSync(join(root, 'src/assets'), dist, { recursive: true });
// Styles, scripts and fonts go in a folder named after their contents, so a saved copy is never out of date.
const fonts = join(root, 'node_modules/@fontsource-variable'), shared = Object.fromEntries([...readdirSync(join(root, 'src/site')).sort().map(f => [f, join(root, 'src/site', f)]), ['geist.woff2', join(fonts, 'geist/files/geist-latin-wght-normal.woff2')], ['geist-mono.woff2', join(fonts, 'geist-mono/files/geist-mono-latin-wght-normal.woff2')]]);
const hash = createHash('sha256'); for (const [f, from] of Object.entries(shared)) hash.update(f).update(readFileSync(from)); const assets = `/a-${hash.digest('hex').slice(0, 10)}`; mkdirSync(join(dist, assets)); for (const [f, from] of Object.entries(shared)) cpSync(from, join(dist, assets, f));
cpSync(join(fonts, 'geist/LICENSE'), join(dist, 'fonts/geist-licence.txt'));
 cpSync(join(root, 'src/card'), join(dist, 'card'), { recursive: true }); cpSync(files, join(dist, 'files'), { recursive: true });

for (const name of ready) { mkdirSync(join(dist, 'pictures/videos'), { recursive: true }); cpSync(join(root, `src/videos/${name}.webp`), join(dist, `pictures/videos/${name}.webp`)); }

// What the tool may fetch, with the checksum it must have.
const manifest = {}; for (const [id, s] of Object.entries(sources)) for (const [path, t] of Object.entries(s.take)) manifest[path] = { source: id, sha256: t.sha256, size: statSync(join(files, path)).size };
const viewer = process.env.CUBEAWAY || join(root, '.cache/cubeaway'), guideData = join(viewer, 'web/data/install.json');
if (!existsSync(guideData)) { console.error('Cubeaway is missing. Run "npm run fetch", or set CUBEAWAY to a copy with its packages installed.'); process.exit(1); }
// Each product with a guide in Cubeaway has an address that opens it.
const guides = Object.entries(JSON.parse(readFileSync(guideData)).guides || {}).filter(([, g]) => g.product).map(([id, g]) => ({ url: `/explore/install/${id}/`, title: `Install the ${g.name} in 3D`, about: `An interactive 3D guide to fitting the ${g.name} to a GameCube, one step at a time.` }));
write('files/manifest.json', JSON.stringify({ files: manifest, sources: Object.fromEntries(Object.entries(sources).map(([id, { name, version, licence, licenceFile, source }]) => [id, { name, version, licence, licenceFile, source }])) }));

// Porpoise and gcdev. Their docs come from their own repos, at a fixed version. Without a copy of a project the site is built as if it did not exist.
const copies = (list) => JSON.parse(readFileSync(join(root, list))).map(p => ({ ...p, dir: join(root, '.cache/projects', p.id), media: join(root, 'src/projects', p.id, 'media') })).filter(p => { const mark = join(p.dir, '.commit'); if (!existsSync(mark)) { console.log(`Without ${p.name}: there is no copy of it here.`); return false; } if (readFileSync(mark, 'utf8') !== [p.commit, ...(p.samples || []).map(s => s.commit)].join(' ')) { console.error(`The copy of ${p.name} is another version. Run "npm run fetch".`); process.exit(1); } return true; }), projects = copies('data/projects.json');
// The API docs of libogc and libogc2: only docs, with no page of their own. Their library.json says which version they describe.
const libraries = copies('data/libraries.json').map(p => { const { version, date } = JSON.parse(readFileSync(join(p.dir, 'library.json'))); return { ...p, library: true, version, date, note: `These are not the official docs of ${p.name}.` }; });
for (const p of projects) { mkdirSync(join(dist, 'pictures', p.id), { recursive: true }); for (const [name, from] of Object.entries(p.pictures)) cpSync(join(p.dir, from), join(dist, 'pictures', p.id, name)); if (existsSync(p.media)) cpSync(p.media, join(dist, 'pictures', p.id), { recursive: true }); }

// The bar and the menu for small screens, on every page.
const LINKS = [['/explore/', 'Explore', 'cube'], ['/guide/', 'Guide', 'compass'], ['/handbook/', 'Handbook', 'book'], ['/card/', 'Prepare a card', 'card'], ...[...projects, ...libraries].map(p => [`/${p.id}/`, p.name, p.icon])], CODE = 'https://github.com/PorpoiseGC/gamecube.guide';
const THEME = `<div class="theme" role="group" aria-label="Colours" hidden>${[['light', 'sun', 'Light'], ['system', 'system', 'Same as the system'], ['dark', 'moon', 'Dark']].map(([t, i, say]) => `<button type="button" data-set-theme="${t}" aria-pressed="false" aria-label="${say}" title="${say}">${icon(i)}</button>`).join('')}</div>`;
const links = (path) => LINKS.map(([to, name]) => `<a href="${to}"${path.startsWith(to) ? ` aria-current="${path === to ? 'page' : 'true'}"` : ''}>${name}</a>`).join('');
const bar = (path) => `<header class="bar"><a class="brand" href="/"><img src="/favicon-96.png" width="32" height="32" alt=""><span>gamecube<span>.guide</span></span></a><nav class="bar-links" aria-label="Main">${links(path)}</nav><button type="button" class="find" data-search hidden aria-keyshortcuts="Meta+K Control+K">${icon('search')}<span>Search</span><kbd class="key" aria-hidden="true">⌘K</kbd></button>${THEME}<button type="button" class="square menu-button" popovertarget="drawer" aria-label="Menu">${icon('menu')}</button></header>`;
const drawer = (path, more = '') => `<div class="drawer" id="drawer" popover><div class="drawer-top"><div class="drawer-head">${THEME}<button type="button" class="square" popovertarget="drawer" popovertargetaction="hide" aria-label="Close the menu">${icon('close')}</button></div><nav aria-label="Main, in the menu">${links(path)}</nav></div>${more}</div>`;
const SEARCH = `<dialog id="search" aria-label="Search"><form><div class="search-top">${icon('search')}<input id="search-field" type="search" autocomplete="off" spellcheck="false" placeholder="Search the whole site" aria-label="Search the site"><button type="button" class="key" data-close aria-label="Close search">Esc</button></div><p role="status"></p><ul></ul><div class="search-foot" aria-hidden="true"><span><kbd class="key">↑</kbd><kbd class="key">↓</kbd> move</span><span><kbd class="key">↵</kbd> open</span></div></form></dialog>`;
// Visits are counted by Fathom, and by Cloudflare, which adds its own script to the pages. The local server takes Fathom out, so that looking at your own copy is not a visit.
const FATHOM = '<!-- Fathom - beautiful, simple website analytics -->\n<script src="https://cdn.usefathom.com/script.js" data-site="HZVQPWKR" defer></script>\n<!-- / Fathom -->';
const COUNTING = readFileSync(join(root, 'src/pages/counting.html'), 'utf8').trim().replace('{{videos}}', ready.length ? ', unless you play a video: those come from YouTube, which then learns about your visit' : '');
// The fade between pages has to be asked for before anything else loads, or Chrome sometimes drops it and reports an error.
const FADE = '@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}', HEAD = `<style>${FADE}</style>\n<script src="${assets}/theme.js"></script>\n<link rel="preload" href="${assets}/geist.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="stylesheet" href="${assets}/bar.css">\n<script type="module" src="${assets}/site.js"></script>\n${FATHOM}`;
const FOOT = `<p>Not connected with Nintendo. GameCube and Wii are Nintendo’s names. We do not host games or anything of Nintendo’s.</p>`, FOOTER = `<footer class="foot"><div class="wide">${FOOT}<nav aria-label="More"><a href="/about/">How this site is made</a><a href="/files/">Files and credits</a><a href="${CODE}">Source code</a></nav></div></footer>`;

const layout = readFileSync(join(root, 'src/pages/layout.html'), 'utf8');
const fillIcons = (html) => html.replace(/\{\{i:(\w+)\}\}/g, (_, n) => icon(n));
const page = (path, name, extra = {}) => {
  const raw = extra.raw ?? readFileSync(join(root, extra.from || `src/pages/${name}.html`), 'utf8'), [, head, body] = raw.match(/^<!--([\s\S]*?)-->\n([\s\S]*)$/), meta = Object.fromEntries(head.trim().split('\n').map(l => l.trim().split(/:\s(.*)/s).slice(0, 2))), url = `/${path.replace(/index\.html$/, '')}`;
  const inner = outward(fillIcons(inPage(body).replace(/\{\{(\w+)\}\}/g, (_, k) => extra[k] ?? '').replace(/<pre data-lang="(\w+)">\n?([\s\S]*?)\n?<\/pre>/g, (_, lang, code) => codeBlock(lang, code))));
  // A project has its own icon in the browser's tab, and its own picture when someone shares the page. The page of a sample shows that sample.
  const own = projects.find(p => url.startsWith(`/${p.id}/`)), library = libraries.find(p => url.startsWith(`/${p.id}/`)), sample = url.match(/^\/porpoise\/docs\/samples\/([\w-]+)\/$/)?.[1], shot = sample && ['', 'samples/'].flatMap(d => ['png', 'webp'].map(type => `/pictures/porpoise/${d}${sample}.${type}`)).find(f => existsSync(join(dist, f)));
  const fill = { ...meta, head: '', icon: own ? `/icons/${own.id}-96.png` : '/favicon-96.png', touch: own ? `/icons/${own.id}-touch.png` : '/apple-touch-icon.png', share: shot || `/pictures/share/${(own || library)?.id || 'guide'}.png`, shareWidth: shot ? 640 : 1280, shareHeight: shot ? sizeOf(join(dist, shot))[1] : 640, shareAlt: shot ? 'A picture from the sample' : own?.shareAlt || (library ? `${library.name}, with a GameCube behind a page of code` : 'gamecube.guide, with a purple GameCube'), ...extra, path: url, assets, headShared: HEAD, bar: bar(url), search: SEARCH, body: extra.doc ? `<div class="docs">${drawer(url, extra.doc.menu)}${extra.doc.body}<div class="docs-foot">${FOOT.replace('</p>', ` <a href="/about/">How this site is made</a>. <a href="/files/">Files and credits</a>.</p>`)}</div></div></div>` : `${drawer(url)}<main id="main" class="wide${name === 'home' ? '' : name === 'project' ? ' project' : ' plain-page'}">${inner}</main>${outward(FOOTER)}` };
  write(path, layout.replace(/\{\{(\w+)\}\}/g, (_, k) => k === 'title' || k === 'description' ? esc(fill[k]) : fill[k] ?? ''));
};

const steps = (r) => `<ol class="steps">${r.steps.map(s => `<li>${s}</li>`).join('')}</ol>${r.notes.length ? `<ul class="notes">${r.notes.map(s => `<li>${s}</li>`).join('')}</ul>` : ''}<p class="tried">${r.tried}</p>`;
const byHand = [['A GameCube with a PicoLoader, PicoBoot or other chip', {}], ['A GameCube started from a game save', { start: 'save' }], ['A Wii that writes the Melee save, with an SD card for the GameCube too', { card: 'wii' }], ['A Wii that writes the Melee save, with no SD card for the GameCube', { card: 'wii', boot: 'memory' }], ['A Wii without the Homebrew Channel', { card: 'wii', hbc: 'no' }]]
  .map(([name, a]) => { const r = recipe({ ...DEFAULTS, ...a }); return `<details><summary>${name}</summary><h3>Files</h3><ul class="files">${r.files.map(f => { const n = r.needs.find(x => x.id === f.need); return `<li><code>${f.path}</code> <span>${f.file ? `<a href="/files/${f.file}" download="${f.path.split('/').pop()}">Download</a>` : `<code>${f.entry}</code> from <a href="${n.url || n.about}">${esc(n.name)}</a>`}</span></li>`; }).join('')}</ul><h3>Then</h3>${steps(r)}</details>`; }).join('\n');

const form = QUESTIONS.map(q => `<fieldset data-q="${q.id}"${applies(q, DEFAULTS) ? '' : ' hidden'}><legend>${q.ask}</legend>${q.hint ? `<p class="hint" id="hint-${q.id}">${q.hint}</p>` : ''}${q.select
  ? `<select name="${q.id}" aria-label="${q.ask}" aria-describedby="hint-${q.id}">${Object.entries(q.options).map(([v, [t]]) => `<option value="${v}"${DEFAULTS[q.id] === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`
  : `<div class="choices">${Object.entries(q.options).map(([v, [t, d]]) => `<label class="choice"><input type="radio" name="${q.id}" value="${v}"${DEFAULTS[q.id] === v ? ' checked' : ''}><span><b>${t}</b><small>${d}</small></span></label>`).join('')}</div>`}</fieldset>`).join('\n');

const table = Object.values(sources).map(s => `<section class="source"><h2>${s.name}</h2><p>${s.about} Made by ${esc(s.by)}.</p><dl><dt>Version</dt><dd>${s.version}</dd><dt>Licence</dt><dd><a href="/files/${s.licenceFile}">${s.licence}</a></dd><dt>Source code</dt><dd><a href="${s.source}">${s.source.replace('https://', '')}</a></dd><dt>Release we took it from</dt><dd><a href="${s.url}">${s.url.split('/').pop()}</a></dd></dl><div class="scroll" tabindex="0" role="region" aria-label="Files from ${s.name}"><table><thead><tr><th scope="col">File</th><th scope="col">Size</th><th scope="col">SHA-256</th></tr></thead><tbody>${Object.entries(s.take).map(([p, t]) => `<tr><td><a href="/files/${p}" download>${p.split('/').pop()}</a></td><td>${kb(manifest[p].size)}</td><td><code>${t.sha256}</code></td></tr>`).join('')}</tbody></table></div></section>`).join('\n');

page('index.html', 'home', { projects: projects.length ? readFileSync(join(root, 'src/projects/home.html'), 'utf8').split('\n').filter(l => !/^<!--/.test(l)).join('\n') : '' });
for (const p of projects) page(`${p.id}/index.html`, 'project', { from: `src/projects/${p.id}/page.html` });
page('card/index.html', 'card', { form, byHand, head: '<script type="module" src="/card/tool.js"></script>' });
page('about/index.html', 'about', { counting: COUNTING });
page('files/index.html', 'files', { table });
page('404.html', '404', { links: [['/guide/', 'compass', 'Get started', 'From a console in a cupboard to your first program'], ['/explore/', 'cube', 'Take a GameCube apart', 'Cubeaway, in your browser'], ['/card/', 'card', 'Prepare an SD card', 'Your browser writes the files for you']].map(([to, i, name, what]) => `<li><a href="${to}">${icon(i)}<span><b>${name}</b><small>${what}</small></span></a></li>`).join(''), head: '<meta name="robots" content="noindex">' });

// The written parts. Each section is a folder of Markdown with a toc.yaml.
const sections = JSON.parse(readFileSync(join(root, 'data/sections.json'))).filter(s => existsSync(join(root, s.dir, 'toc.yaml'))).map(s => readSection({ ...s, dir: join(root, s.dir) })).concat(projects.map(p => readSection({ id: `${p.id}/docs`, name: p.name, icon: p.icon, dir: p.dir, toc: join(root, 'src/projects', p.id, 'toc.yaml'), project: p, edit: `${p.repo}/edit/main` })), libraries.map(p => readSection({ id: p.id, name: p.name, icon: p.icon, dir: p.dir, toc: join(p.dir, 'toc.yaml'), project: p, edit: `${p.repo}/edit/main` })));
for (const p of sections.flatMap(s => s.pages)) p.source = inMarkdown(p.source);
const problems = render(sections, new Set(['/', '/explore/', ...guides.map(g => g.url), '/card/', '/files/', '/about/', ...projects.map(p => `/${p.id}/`), ...Object.keys(manifest).map(f => '/files/' + f)])), search = [];
for (const p of sections.flatMap(s => s.pages)) p.html = fromLinks(p.html);
for (const s of sections) for (const p of s.pages) for (const [from, to] of p.pictures) { mkdirSync(dirname(join(dist, to)), { recursive: true }); cpSync(from, join(dist, to)); }
for (const s of sections) for (const p of s.pages) {
  const home = p === s.pages[0] && !p.group;
  page(p.url.slice(1) + 'index.html', '', { raw: `<!--\ntitle: ${home ? s.name + (s.project ? ' docs' : '') : p.title + ': ' + s.name}, gamecube.guide\ndescription: ${p.summary.replaceAll('-->', '').slice(0, 200)}\n-->\n`, doc: docPage(sections, s, p), head: `<link rel="alternate" type="text/markdown" href="${p.markdown}" title="This page as Markdown">\n<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: docPage(sections, s, p).crumbs.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(url ? { item: 'https://gamecube.guide' + url } : {}) })) }).replaceAll('<', '\\u003c')}</script>` });
  write(p.markdown.slice(1), p.plain); const isApi = s.project?.library && p.path.startsWith('api'), constants = isApi && !/^api(\/differences)?$/.test(p.path) ? p.html.split(/(?=<h3 id=")/).flatMap(part => { const at = part.match(/^<h3 id="([^"]+)"/)?.[1]; return at ? [...part.matchAll(/<tr>\s*<td><code>([A-Z_]\w{3,})<\/code>/g)].filter(([, n]) => n === n.toUpperCase()).map(([, n]) => [n, at]) : []; }) : []; // a constant is a row in a table: it leads to the heading above it
  search.push({ u: p.url, t: p.h1 || p.title, s: s.name, h: [...p.headings.map(h => [h.text, h.anchor]), ...constants], x: isApi ? p.summary : p.text });
}
for (const p of projects) { const text = readFileSync(join(root, `src/projects/${p.id}/page.html`), 'utf8'); search.push({ u: `/${p.id}/`, t: `About ${p.name}`, s: 'Tools', h: [], x: text.match(/description: (.*)/)[1] }); }
search.push({ u: '/explore/', t: 'Cubeaway: take a GameCube apart in 3D', s: 'Tools', h: [], x: 'A 3D GameCube in your browser. Undo the screws, lift out the parts, look at the motherboard, disc drive, controllers and memory cards, and follow a PicoLoader install step by step.' });
for (const g of guides) search.push({ u: g.url, t: g.title, s: 'Install guides', h: [], x: g.about });
search.push({ u: '/card/', t: 'Prepare an SD card', s: 'Tools', h: [], x: 'Put Swiss on an SD card for a GameCube, SD2SP2, GC2SD, SD Gecko or PicoLoader, or prepare a Wii card that writes GameCube memory cards.' });
write('search.json', JSON.stringify(search));
write('llms.txt', `# gamecube.guide\n\n> Guides and tools for running your own software on a Nintendo GameCube. Every page of the Guide, the Handbook and the docs is also Markdown: ask for it with the header Accept: text/markdown, or use the addresses below.\n\n${sections.map(s => `## ${s.name}${s.project ? ' docs' : ''}\n\n${s.pages.map(p => `- [${p.title}](https://gamecube.guide${p.markdown}): ${p.summary}`).join('\n')}`).join('\n\n')}\n`);
write('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: https://gamecube.guide/sitemap.xml\n');
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/explore/', '/explore/credits/', ...guides.map(g => g.url), '/card/', '/files/', '/about/', ...projects.map(p => `/${p.id}/`), ...sections.flatMap(s => s.pages.map(p => p.url))].map(u => `<url><loc>https://gamecube.guide${u}</loc></url>`).join('')}</urlset>\n`);
// Cubeaway, under the same bar. It comes from its own repo and is built for this address.
const explore = join(dist, 'explore'), frame = join(root, '.cache/frame.json');
if (!existsSync(join(viewer, 'web/node_modules/three'))) { console.error('Cubeaway is missing. Run "npm run fetch", or set CUBEAWAY to a copy with its packages installed.'); process.exit(1); }
writeFileSync(frame, JSON.stringify({ counting: outward(COUNTING), head: `\n${HEAD}\n<link rel="stylesheet" href="${assets}/explore.css">`, top: `${bar('/explore/')}\n${drawer('/explore/')}\n${SEARCH}`, keep: ['/favicon-96.png', '/search.json', ...Object.keys(shared).filter(f => f !== 'site.css').map(f => `${assets}/${f}`)] }));
execFileSync(process.execPath, [join(viewer, 'web/tools/build-site.mjs'), '--out', explore, '--base', '/explore/', '--frame', frame], { stdio: ['ignore', 'ignore', 'inherit'] });
cpSync(join(root, 'src/explore'), explore, { recursive: true });
const { script } = JSON.parse(readFileSync(join(explore, 'viewer.json'))); rmSync(join(explore, 'viewer.json'));
writeFileSync(join(dist, '_headers'), readFileSync(join(dist, '_headers'), 'utf8').trimEnd().replace("style-src 'self'", `style-src 'self' 'sha256-${createHash('sha256').update(FADE).digest('base64')}'`).replace("; form-action", ready.length ? '; frame-src https://www.youtube-nocookie.com; form-action' : '; form-action') + `
  Cache-Control: public, max-age=0, must-revalidate

/explore/*
  ! Content-Security-Policy
  Content-Security-Policy: default-src 'none'; script-src 'self' '${script}' https://static.cloudflareinsights.com https://cdn.usefathom.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.usefathom.com; connect-src 'self' https://cdn.usefathom.com; font-src 'self'; manifest-src 'self'; worker-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'

/a-*
  ! Cache-Control
  Cache-Control: public, max-age=300, must-revalidate
`);
if (problems.length) { console.error(problems.join('\n')); if (!process.env.DRAFT) process.exit(1); }
console.log('Built dist/');
