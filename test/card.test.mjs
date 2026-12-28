import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { QUESTIONS, DEFAULTS, MELEE, applies, recipe } from '../src/card/recipes.js';
import { crc32, makeZip, readZip } from '../src/card/zip.js';
import { appPath, compare, look, read, write } from '../src/card/disk.js';

const sources = JSON.parse(readFileSync(new URL('../data/sources.json', import.meta.url))), ours = new Set(Object.values(sources).flatMap(s => Object.keys(s.take))), bytes = (s) => new TextEncoder().encode(s);
// Every answer to every question, together.
const every = QUESTIONS.reduce((all, q) => all.flatMap(a => Object.keys(q.options).map(v => ({ ...a, [q.id]: v }))), [{}]);

test('every set of answers gives a complete recipe', () => {
  for (const a of every) {
    const r = recipe(a); assert.ok(r.title && r.tried && r.steps.length > 2);
    for (const f of r.files) { assert.ok(f.file ? ours.has(f.file) : r.needs.some(n => n.id === f.need), f.path); assert.ok(!f.path.startsWith('/') && !f.path.includes('..')); }
    assert.equal(new Set(r.files.map(f => f.path)).size, r.files.length); assert.doesNotMatch(JSON.stringify(r), /undefined|null,"steps/);
  }
});
test('the default answers exist and hidden questions stay hidden', () => { for (const q of QUESTIONS) assert.ok(DEFAULTS[q.id] in q.options); assert.ok(!applies(QUESTIONS.find(q => q.id === 'disc'), DEFAULTS)); });
test('the save on the card matches the disc', () => { for (const d of Object.keys(MELEE)) assert.ok(recipe({ ...DEFAULTS, card: 'wii', disc: d }).files.some(f => f.path === `MCBACKUP/DOL-${d}.gci`)); });
test('Serial Port 1 with a game save warns that gekkoboot will not find the card', () => assert.match(recipe({ ...DEFAULTS, adapter: 'sp1', start: 'save' }).notes.join(), /does not look for a card in Serial Port 1/));

test('crc32 matches the published check value', () => assert.equal(crc32(bytes('123456789')), 0xcbf43926));
test('archives we make open in unzip and in our own reader', async () => {
  const files = [{ path: 'ipl.dol', data: bytes('hello') }, { path: 'a/b/c.bin', data: new Uint8Array(70000).fill(7) }], zip = new Uint8Array(await makeZip(files).arrayBuffer()), dir = mkdtempSync(join(tmpdir(), 'zip-'));
  writeFileSync(join(dir, 'x.zip'), zip); execFileSync('unzip', ['-q', join(dir, 'x.zip'), '-d', join(dir, 'out')]); assert.equal(readFileSync(join(dir, 'out/ipl.dol'), 'utf8'), 'hello'); assert.equal(readFileSync(join(dir, 'out/a/b/c.bin')).length, 70000);
  const back = readZip(zip); assert.deepEqual([...back.keys()], ['ipl.dol', 'a/b/c.bin']); assert.deepEqual(await back.get('a/b/c.bin')(), files[1].data);
});
test('damaged and wrong archives are refused', async () => {
  assert.throws(() => readZip(bytes('not a zip')), /not a ZIP/); const zip = new Uint8Array(await makeZip([{ path: 'a', data: bytes('hello') }]).arrayBuffer()); zip[31] ^= 1; await assert.rejects(readZip(zip).get('a')(), /damaged/);
});
test('compressed archives are read', { skip: !existsSync('/usr/bin/zip') }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'zip-')); writeFileSync(join(dir, 'big.txt'), 'abc'.repeat(5000)); execFileSync('zip', ['-q', '-j', join(dir, 'x.zip'), join(dir, 'big.txt')]);
  assert.equal(new TextDecoder().decode(await readZip(new Uint8Array(readFileSync(join(dir, 'x.zip')))).get('big.txt')()), 'abc'.repeat(5000));
});

test('programs go in the apps folder and nowhere else', () => {
  assert.equal(appPath('My Game v2.dol'), 'apps/my-game-v2/default.dol'); assert.equal(appPath('apps/thing/default.dol'), 'apps/thing/default.dol'); assert.equal(appPath('APPS/thing/a.bnr'), 'apps/thing/a.bnr');
  for (const bad of ['ipl.txt', 'apps/x', 'apps/../ipl.dol/x', 'apps/a/../../b', 'swiss/patches/x', 'apps//x', 'apps/a:b/c']) assert.equal(appPath(bad), null, bad);
});

// A small stand-in for the browser's folder objects.
class Folder { constructor() { this.kids = new Map(); } get(name, Kind, create) { let k = this.kids.get(name); if (!k) { if (!create) throw Object.assign(new Error(), { name: 'NotFoundError' }); this.kids.set(name, k = new Kind()); } if (!(k instanceof Kind)) throw Object.assign(new Error(), { name: 'TypeMismatchError' }); return k; }
  async getDirectoryHandle(n, { create } = {}) { return this.get(n, Folder, create); } async getFileHandle(n, { create } = {}) { return this.get(n, File_, create); } entries() { return this.kids.entries(); } }
class File_ { data = new Uint8Array(); static fail = false; async getFile() { return new Blob([this.data]); } async createWritable() { let d; return { write: async x => { if (File_.fail) throw Object.assign(new Error(), { name: 'QuotaExceededError' }); d = x; }, close: async () => { this.data = d; }, abort: async () => {} }; } }
const str = async (r, p) => { const d = await read(r, p); return d && new TextDecoder().decode(d); };

test('writing adds, leaves alone and keeps what it replaces', async () => {
  const card = new Folder(), v = (s) => [{ path: 'ipl.dol', data: bytes(s) }, { path: 'swiss/patches/x', data: bytes('x') }];
  assert.deepEqual((await compare(card, v('one'))).map(f => f.state), ['add', 'add']); await write(card, v('one')); assert.equal(await str(card, 'swiss/patches/x'), 'x');
  assert.deepEqual((await compare(card, v('two'))).map(f => f.state), ['replace', 'same']); const done = await write(card, v('two')); assert.equal(done[0].kept, 'ipl.dol.old'); assert.equal(await str(card, 'ipl.dol.old'), 'one');
  await write(card, v('three')); assert.equal(await str(card, 'ipl.dol.old'), 'one'); assert.equal(await str(card, 'ipl.dol.old2'), 'two'); assert.equal(await str(card, 'ipl.dol'), 'three');
  await write(card, v('one')); await write(card, v('three')); assert.equal(card.kids.size, 5, 'identical old copies are not made twice');
});
test('a full card leaves the old file as it was', async () => { const card = new Folder(); await write(card, [{ path: 'ipl.dol', data: bytes('one') }]); File_.fail = true; await assert.rejects(write(card, [{ path: 'ipl.dol', data: bytes('two') }])); File_.fail = false; assert.equal(await str(card, 'ipl.dol'), 'one'); });
test('a folder on a computer is recognised', async () => { const f = new Folder(); await f.getDirectoryHandle('Documents', { create: true }); assert.deepEqual((await look(f)).wrong, ['Documents']); assert.deepEqual((await look(new Folder())).wrong, []); });
