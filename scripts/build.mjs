// Writes the finished site to dist/. Pages work without JavaScript; the card tool is added on top.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { docPage, readSection, render } from './docs.mjs';
import { recipe, QUESTIONS, DEFAULTS, applies } from '../src/card/recipes.js';

const root = fileURLToPath(new URL('..', import.meta.url)), dist = join(root, 'dist'), files = join(root, '.cache/files');
if (!existsSync(files)) { console.error('Run "npm run fetch" first. It downloads the programs that go on the cards.'); process.exit(1); }
const sources = JSON.parse(readFileSync(join(root, 'data/sources.json')));
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kb = (n) => n < 1024 ? `${n} bytes` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`;
const write = (path, text) => { const to = join(dist, path); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, text); };

rmSync(dist, { recursive: true, force: true }); mkdirSync(dist, { recursive: true });
cpSync(join(root, 'src/assets'), dist, { recursive: true }); cpSync(join(root, 'src/card'), join(dist, 'card'), { recursive: true }); cpSync(files, join(dist, 'files'), { recursive: true });

// What the tool may fetch, with the checksum it must have.
const manifest = {}; for (const [id, s] of Object.entries(sources)) for (const [path, t] of Object.entries(s.take)) manifest[path] = { source: id, sha256: t.sha256, size: statSync(join(files, path)).size };
write('files/manifest.json', JSON.stringify({ files: manifest, sources: Object.fromEntries(Object.entries(sources).map(([id, { name, version, licence, licenceFile, source }]) => [id, { name, version, licence, licenceFile, source }])) }));

const layout = readFileSync(join(root, 'src/pages/layout.html'), 'utf8');
const page = (path, name, extra = {}) => {
  const raw = extra.raw ?? readFileSync(join(root, `src/pages/${name}.html`), 'utf8'), [, head, body] = raw.match(/^<!--([\s\S]*?)-->\n([\s\S]*)$/), meta = Object.fromEntries(head.trim().split('\n').map(l => l.trim().split(/:\s(.*)/s).slice(0, 2)));
  const fill = { ...meta, head: '', path: path.replace(/index\.html$/, ''), ...extra, body: extra.content ?? body.replace(/\{\{(\w+)\}\}/g, (_, k) => extra[k] ?? '') };
  write(path, layout.replace(/\{\{(\w+)\}\}/g, (_, k) => k === 'title' || k === 'description' ? esc(fill[k]) : fill[k] ?? ''));
};

const steps = (r) => `<ol>${r.steps.map(s => `<li>${s}</li>`).join('')}</ol>${r.notes.length ? `<ul class="notes">${r.notes.map(s => `<li>${s}</li>`).join('')}</ul>` : ''}<p class="tried">${r.tried}</p>`;
const byHand = [['A GameCube with a PicoLoader, PicoBoot or other chip', {}], ['A GameCube started from a game save', { start: 'save' }], ['A Wii that writes the Melee save, with an SD card for the GameCube too', { card: 'wii' }], ['A Wii that writes the Melee save, with no SD card for the GameCube', { card: 'wii', boot: 'memory' }], ['A Wii without the Homebrew Channel', { card: 'wii', hbc: 'no' }]]
  .map(([name, a]) => { const r = recipe({ ...DEFAULTS, ...a }); return `<details><summary>${name}</summary><h3>Files</h3><ul class="files">${r.files.map(f => { const n = r.needs.find(x => x.id === f.need); return `<li><code>${f.path}</code> <span>${f.file ? `<a href="/files/${f.file}" download="${f.path.split('/').pop()}">Download</a>` : `<code>${f.entry}</code> from <a href="${n.url || n.about}">${esc(n.name)}</a>`}</span></li>`; }).join('')}</ul><h3>Then</h3>${steps(r)}</details>`; }).join('\n');

const form = QUESTIONS.map(q => `<fieldset data-q="${q.id}"${applies(q, DEFAULTS) ? '' : ' hidden'}><legend>${q.ask}</legend>${q.hint ? `<p class="hint" id="hint-${q.id}">${q.hint}</p>` : ''}${q.select
  ? `<select name="${q.id}" aria-label="${q.ask}" aria-describedby="hint-${q.id}">${Object.entries(q.options).map(([v, [t]]) => `<option value="${v}"${DEFAULTS[q.id] === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`
  : `<div class="choices">${Object.entries(q.options).map(([v, [t, d]]) => `<label class="choice"><input type="radio" name="${q.id}" value="${v}"${DEFAULTS[q.id] === v ? ' checked' : ''}><span><b>${t}</b><small>${d}</small></span></label>`).join('')}</div>`}</fieldset>`).join('\n');

const table = Object.values(sources).map(s => `<section class="source"><h2>${s.name}</h2><p>${s.about} Made by ${esc(s.by)}.</p><dl><dt>Version</dt><dd>${s.version}</dd><dt>Licence</dt><dd><a href="/files/${s.licenceFile}">${s.licence}</a></dd><dt>Source code</dt><dd><a href="${s.source}">${s.source.replace('https://', '')}</a></dd><dt>Release we took it from</dt><dd><a href="${s.url}">${s.url.split('/').pop()}</a></dd></dl><div class="scroll" tabindex="0" role="region" aria-label="Files from ${s.name}"><table><thead><tr><th scope="col">File</th><th scope="col">Size</th><th scope="col">SHA-256</th></tr></thead><tbody>${Object.entries(s.take).map(([p, t]) => `<tr><td><a href="/files/${p}" download>${p.split('/').pop()}</a></td><td>${kb(manifest[p].size)}</td><td><code>${t.sha256}</code></td></tr>`).join('')}</tbody></table></div></section>`).join('\n');

page('index.html', 'home');
page('card/index.html', 'card', { form, byHand, head: '<script type="module" src="/card/tool.js"></script>' });
page('about/index.html', 'about');
page('files/index.html', 'files', { table });
page('404.html', '404', { head: '<meta name="robots" content="noindex">' });

// The written parts. Each section is a folder of Markdown with a toc.yaml.
const sections = JSON.parse(readFileSync(join(root, 'data/sections.json'))).filter(s => existsSync(join(root, s.dir, 'toc.yaml'))).map(s => readSection({ ...s, dir: join(root, s.dir) }));
const problems = render(sections, new Set(['/', '/card/', '/files/', '/about/', ...Object.keys(manifest).map(f => '/files/' + f)])), search = [];
for (const s of sections) for (const p of s.pages) {
  const home = p === s.pages[0] && !p.group;
  page(p.url.slice(1) + 'index.html', '', { raw: `<!--\ntitle: ${home ? s.name : p.title + ': ' + s.name}, gamecube.guide\ndescription: ${p.summary.replaceAll('-->', '').slice(0, 200)}\n-->\n`, doc: true, content: docPage(s, p) });
  write(p.url.slice(1) + 'page.md', p.source); search.push({ u: p.url, t: p.h1 || p.title, s: s.name, h: p.headings.map(h => [h.text, h.anchor]), x: p.text });
}
search.push({ u: '/card/', t: 'Prepare an SD card', s: 'Tools', h: [], x: 'Put Swiss on an SD card for a GameCube, SD2SP2, GC2SD, SD Gecko or PicoLoader, or prepare a Wii card that writes GameCube memory cards.' });
write('search.json', JSON.stringify(search));
write('llms.txt', `# gamecube.guide\n\n> Guides and tools for running your own software on a Nintendo GameCube. Every page is also available as Markdown.\n\n${sections.map(s => `## ${s.name}\n\n${s.pages.map(p => `- [${p.title}](https://gamecube.guide${p.url}page.md): ${p.summary}`).join('\n')}`).join('\n\n')}\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/card/', '/files/', '/about/', ...sections.flatMap(s => s.pages.map(p => p.url))].map(u => `<url><loc>https://gamecube.guide${u}</loc></url>`).join('')}</urlset>\n`);
if (problems.length) { console.error(problems.join('\n')); if (!process.env.DRAFT) process.exit(1); }
console.log('Built dist/');
