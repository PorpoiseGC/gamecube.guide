// Writes the finished site to dist/. Pages work without JavaScript; the card tool is added on top.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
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
  const raw = readFileSync(join(root, `src/pages/${name}.html`), 'utf8'), [, head, body] = raw.match(/^<!--([\s\S]*?)-->\n([\s\S]*)$/), meta = Object.fromEntries(head.trim().split('\n').map(l => l.trim().split(/:\s(.*)/s).slice(0, 2)));
  const fill = { ...meta, head: '', path: path.replace(/index\.html$/, ''), ...extra, body: body.replace(/\{\{(\w+)\}\}/g, (_, k) => extra[k] ?? '') };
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
page('files/index.html', 'files', { table });
page('404.html', '404', { head: '<meta name="robots" content="noindex">' });
console.log('Built dist/');
