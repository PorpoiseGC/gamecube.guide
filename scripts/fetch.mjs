// Downloads each program from its author's release page, checks it, and unpacks the few files a card needs into .cache/files. Nothing downloaded is kept in git.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readZip } from '../src/card/zip.js';

const root = fileURLToPath(new URL('..', import.meta.url)), cache = join(root, '.cache'), out = join(cache, 'files');
const sources = JSON.parse(readFileSync(join(root, 'data/sources.json')));
const sha = (d) => createHash('sha256').update(d).digest('hex');
const save = (path, data) => { const to = join(out, path); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, data); };
async function get(url) { const r = await fetch(url); if (!r.ok) throw new Error(`${url} answered ${r.status}`); return new Uint8Array(await r.arrayBuffer()); }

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
