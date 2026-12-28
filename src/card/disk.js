// Looks at a card and writes to it. Nothing here deletes a file: one that would be replaced is copied to a new name first.
export const hash = async (data) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('');
export const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const missing = (e) => e.name === 'NotFoundError';

async function folder(root, path, create) {
  let dir = root; for (const part of path.split('/').slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create }); return dir;
}
/** The file's contents, or null if it is not there. */
export async function read(root, path) {
  try { const file = await (await (await folder(root, path, false)).getFileHandle(path.split('/').pop())).getFile(); return new Uint8Array(await file.arrayBuffer()); }
  catch (e) { if (missing(e)) return null; if (e.name === 'TypeMismatchError') throw new Error(`The card has a file and a folder that clash at ${path}. Rename the one on the card, then try again.`); throw e; }
}
async function put(root, path, data) {
  const file = await (await folder(root, path, true)).getFileHandle(path.split('/').pop(), { create: true });
  const out = await file.createWritable(); try { await out.write(data); await out.close(); } catch (e) { await out.abort().catch(() => {}); throw e; }
  const back = await read(root, path); if (!back || !same(back, data)) throw new Error(`${path} did not read back correctly. The card may be full or failing.`);
}

/** Says what writing would do to each file: 'add', 'same' or 'replace'. */
export async function compare(root, files) {
  return Promise.all(files.map(async f => { const old = await read(root, f.path); return { ...f, state: !old ? 'add' : same(old, f.data) ? 'same' : 'replace' }; }));
}

/** A free name for the old copy. If an identical copy is already there, that one will do. */
async function spare(root, path, old) {
  for (let n = 1; ; n++) { const name = `${path}.old${n > 1 ? n : ''}`, there = await read(root, name); if (!there) return { name, write: true }; if (same(there, old)) return { name, write: false }; }
}
export async function write(root, files, progress = () => {}) {
  const done = [];
  for (const f of files) {
    progress(f.path, done.length); const old = await read(root, f.path);
    if (old && same(old, f.data)) { done.push({ path: f.path, state: 'same' }); continue; }
    let kept; if (old) { const s = await spare(root, f.path, old); if (s.write) await put(root, s.name, old); kept = s.name; }
    await put(root, f.path, f.data); done.push({ path: f.path, state: old ? 'replace' : 'add', kept });
  }
  return done;
}

const COMPUTER = ['applications', 'users', 'windows', 'program files', 'desktop', 'documents', 'downloads', 'library', 'node_modules', '.git', 'package.json', 'appdata', 'system32'];
/** The first names on the card, and whether it looks like a folder on a computer instead. */
export async function look(root) {
  const names = []; for await (const [name] of root.entries()) if (!name.startsWith('._')) names.push(name);
  names.sort((a, b) => a.localeCompare(b)); const wrong = names.filter(n => COMPUTER.includes(n.toLowerCase()));
  return { names: names.filter(n => !n.startsWith('.') && n !== 'System Volume Information'), wrong };
}

/** Where a person's own program goes. Only the apps folder is ever taken from a ZIP. */
export function appPath(name) {
  const dol = name.match(/^([^/]*)\.dol$/i); if (dol) return `apps/${dol[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'program'}/default.dol`;
  const parts = name.split('/'); if (parts[0].toLowerCase() !== 'apps' || parts.length < 3) return null;
  return parts.every(p => p && p !== '.' && p !== '..' && !/[<>:"|?*\x00-\x1f]|[. ]$/.test(p)) ? ['apps', ...parts.slice(1)].join('/') : null;
}
