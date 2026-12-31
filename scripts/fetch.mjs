// Downloads each program from its author's release page, checks it, and unpacks the few files a card needs into .cache/files. Nothing downloaded is kept in git.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { readZip } from '../src/card/zip.js';
import { homeOf } from './docs.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), cache = join(root, '.cache'), out = join(cache, 'files');
const sources = JSON.parse(readFileSync(join(root, 'data/sources.json')));
const sha = (d) => createHash('sha256').update(d).digest('hex');
const save = (path, data) => { const to = join(out, path); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, data); };
async function get(url) { const r = await fetch(url); if (!r.ok) throw new Error(`${url} answered ${r.status}`); return new Uint8Array(await r.arrayBuffer()); }

// Cubeaway comes from its own repo, at the commit named in data/cubeaway.json. Its history is needed for the dates on its credits page, but not its old files.
async function cubeaway() {
  const { repo, commit } = JSON.parse(readFileSync(join(root, 'data/cubeaway.json'))), dir = join(cache, 'cubeaway'), git = (...a) => execFileSync('git', ['-C', dir, ...a], { stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim(); mkdirSync(cache, { recursive: true });
  if (!existsSync(join(dir, '.git'))) execFileSync('git', ['clone', '--quiet', '--filter=blob:none', '--no-checkout', repo, dir], { stdio: 'inherit' });
  try { git('cat-file', '-e', `${commit}^{commit}`); } catch { git('fetch', '--quiet', 'origin'); } git('checkout', '--quiet', '--detach', commit);
  execFileSync('npm', ['ci', '--silent', '--no-audit', '--no-fund'], { cwd: join(dir, 'web'), stdio: 'inherit' }); console.log(`Cubeaway ready at ${commit.slice(0, 7)}`);
}
const viewer = process.env.CUBEAWAY ? null : cubeaway();

// The docs and a few pictures of our own projects, at the commit named in data/projects.json: from the folder beside this one if it has that commit, or else from GitHub. Porpoise's sample programs live in other repos, listed under `samples`, and their files are put beside its docs. The API docs of libogc and libogc2, in data/libraries.json, bring their own toc.yaml.
const libraries = JSON.parse(readFileSync(join(root, 'data/libraries.json'))).map(p => ({ ...p, library: true, pictures: {} }));
for (const p of [...JSON.parse(readFileSync(join(root, 'data/projects.json'))), ...libraries]) {
  const to = join(cache, 'projects', p.id); rmSync(to, { recursive: true, force: true }); mkdirSync(to, { recursive: true });
  const from = ({ repo, local, commit, folder, whole }) => {
    const has = (dir) => { try { execFileSync('git', ['-C', dir, 'cat-file', '-e', `${commit}^{commit}`], { stdio: 'ignore' }); return true; } catch { return false; } }; let dir = join(root, local);
    if (!has(dir)) { dir = join(cache, 'projects', `${repo.split('/').pop()}.git`); if (!has(dir)) { rmSync(dir, { recursive: true, force: true }); execFileSync('git', ['clone', '--quiet', '--bare', repo, dir], { stdio: 'inherit' }); } }
    return (paths) => paths.length && execFileSync('tar', ['-x', '-C', to], { input: execFileSync('git', ['-C', dir, 'archive', ...(whole ? [`--prefix=${folder}`] : []), commit, ...paths.map(f => whole ? f.slice(folder.length) : f)], { maxBuffer: 1 << 28 }) });
  };
  const homes = [p, ...(p.samples || [])].map(h => ({ h, get: from(h) })), take = (paths) => { for (const { h, get } of homes) get(paths.filter(f => homeOf(p, f) === h)); };
  const listed = p.library ? { toc: 'toc.yaml', library: 'library.json' } : YAML.parse(readFileSync(join(root, 'src/projects', p.id, 'toc.yaml'), 'utf8')).files || {}; take([...new Set(['README.md', 'docs', ...Object.values(listed).filter(f => !f.startsWith('docs/')), ...Object.values(p.pictures)])]);
  // Pages may show pictures from elsewhere in the repo.
  const shown = readdirSync(to, { recursive: true }).filter(f => f.endsWith('.md')).flatMap(f => [...readFileSync(join(to, f), 'utf8').matchAll(/!\[[^\]]*\]\((?!https?:)([^)\s]+)\)/g)].map(m => posix.join(posix.dirname(f), m[1]))).filter(f => !f.startsWith('..') && !existsSync(join(to, f))); if (shown.length) take([...new Set(shown)]);
  writeFileSync(join(to, '.commit'), [p.commit, ...(p.samples || []).map(s => s.commit)].join(' ')); console.log(`${p.name}: docs ready at ${p.commit.slice(0, 7)}`);
}

rmSync(out, { recursive: true, force: true }); mkdirSync(cache, { recursive: true });
for (const [id, s] of Object.entries(sources)) {
  const file = join(cache, `${s.sha256.slice(0, 12)}-${s.url.split('/').pop()}`);
  if (!existsSync(file) || sha(readFileSync(file)) !== s.sha256) {
    console.log(`Downloading ${s.name} ${s.version}`); const data = await get(s.url);
    if (sha(data) !== s.sha256) throw new Error(`${s.url} is not the file we checked. Expected ${s.sha256}, got ${sha(data)}.`);
    writeFileSync(file, data);
  }
  const tar = file.endsWith('.tar.xz'), zip = tar ? null : readZip(new Uint8Array(readFileSync(file))), dir = tar ? mkdtempSync(join(cache, 'unpack-')) : null;
  if (tar) execFileSync('tar', ['-xJf', file, '-C', dir]);
  // A file is either in the ZIP itself, in the tar, or in a ZIP inside the tar.
  const open = async (t) => zip ? zip.get(t.entry)() : t.entry ? readZip(new Uint8Array(readFileSync(join(dir, t.from)))).get(t.entry)() : readFileSync(join(dir, t.from));
  for (const [path, t] of Object.entries(s.take)) { const data = await open(t); if (sha(data) !== t.sha256) throw new Error(`${path} has changed: ${sha(data)}`); save(path, data); }
  if (s.licences) for (const [name, unpack] of readZip(new Uint8Array(readFileSync(join(dir, s.licences.from))))) if (name.endsWith('.txt')) save(s.licences.to + name.split('/').pop(), await unpack());
  if (s.licenceUrl) save(s.licenceFile, await get(s.licenceUrl));
  if (!existsSync(join(out, s.licenceFile))) throw new Error(`${id} has no licence file.`);
  if (dir) rmSync(dir, { recursive: true }); console.log(`${s.name}: ${Object.keys(s.take).length} files ready`);
}
await viewer;
