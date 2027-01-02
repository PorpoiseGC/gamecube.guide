import { QUESTIONS, DEFAULTS, applies, recipe } from './recipes.js';
import { readZip, makeZip } from './zip.js';
import { appPath, compare, hash, look, write } from './disk.js';

const $ = (s) => document.querySelector(s), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const size = (n) => n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`, count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const canWrite = 'showDirectoryPicker' in window && !/Android/i.test(navigator.userAgent); // Android reportedly refuses the top folder of a card

const answers = { ...DEFAULTS }, given = new Map(), programs = new Map(), fetched = new Map(); // given: files handed over by the person, by need. programs: card path to contents.
let card = null, plan = null, turn = 0, busy = false, manifest;

// Links such as ?card=wii&hbc=no open the page with those answers.
for (const [k, v] of new URLSearchParams(location.search)) { const q = QUESTIONS.find(x => x.id === k); if (q && Object.hasOwn(q.options, v)) answers[k] = v; }
for (const q of QUESTIONS) { const f = $('#form').elements[q.id]; f.value = answers[q.id]; }

async function ours(file) {
  if (!fetched.has(file)) fetched.set(file, (async () => {
    manifest ||= fetch('/files/manifest.json').then(r => { if (!r.ok) throw new Error('The list of files did not load. Reload the page and try again.'); return r.json(); });
    const want = (await manifest).files[file], r = await fetch('/files/' + file); if (!r.ok) throw new Error(`${file} did not download. Check your connection and try again.`);
    const data = new Uint8Array(await r.arrayBuffer()); if (await hash(data) !== want.sha256) throw new Error(`${file} is not the file we checked, so nothing was written.`); return data;
  })().catch(e => { fetched.delete(file); manifest = null; throw e; }));
  return fetched.get(file);
}
const wanted = () => recipe(answers), waiting = (r) => r.needs.filter(n => !given.has(n.id));
/** Every file with its contents, ready to write. */
async function contents() {
  const r = wanted(), out = [];
  for (const f of r.files) {
    if (f.file) out.push({ ...f, data: await ours(f.file) });
    else { const g = given.get(f.need); out.push({ ...f, path: f.path.endsWith('/') ? f.path + g.name : f.path, data: g.files ? await g.files.get(f.entry)() : g.data }); }
  }
  if (r.programs) for (const [path, data] of programs) out.push({ path, data, what: 'Your program' });
  return out;
}

function say(text, bad = false) { $('#status').textContent = text; $('#status').className = bad ? 'box warn' : ''; }
const counted = (what) => window.count?.(`${what} ${answers.card === 'wii' ? 'Wii' : 'GameCube'} card`);
const clash = (e) => e.name === 'NotAllowedError' ? 'The browser was not given permission to change the card. Choose the card again and allow it.' : e.name === 'QuotaExceededError' ? 'The card is full. Free some space on it, then try again.' : e.name === 'NoModificationAllowedError' ? 'The card is locked, or another program is using it. Check the small switch on its side.' : e.name === 'NotFoundError' ? 'The card is no longer there. Put it back and choose it again.' : e.message;

const WORDS = { add: 'new', same: 'already there', replace: 'replaces yours' };
function rows(list) {
  $('#plan').replaceChildren(...list.map(f => { const li = el('li', { className: f.state || (f.missing ? 'missing' : '') }, el('code', { textContent: f.path }), el('span', { textContent: f.missing ? 'waiting for your download' : f.state ? WORDS[f.state] : f.what })); return li; }));
}

/** Brings the page in line with the answers. Called after every change. */
async function refresh() {
  const mine = ++turn, r = wanted(), left = waiting(r); plan = null;
  for (const q of QUESTIONS) $(`[data-q=${q.id}]`).hidden = !applies(q, answers);
  $('#needs').hidden = !r.needs.length; $('#programs').hidden = !r.programs; $('#next').hidden = true; $('#write').hidden = true; $('#zip').disabled = $('#pick').disabled = left.length > 0; $('#zip').className = canWrite ? 'button quiet' : 'button';
  $('#sd-about').textContent = r.title + '.';
  rows([...r.files.map(f => ({ ...f, path: f.path.endsWith('/') && given.has(f.need) ? f.path + given.get(f.need).name : f.path, missing: f.need && !given.has(f.need) })), ...(r.programs ? [...programs.keys()].map(path => ({ path, what: 'Your program' })) : [])]);
  if (left.length) { say(`Still needed: ${left.map(n => n.name).join(' and ')}.`); return; }
  if (!card) { say(''); return; }
  say('Looking at the card…');
  try {
    const seen = await look(card), list = await compare(card, await contents()); if (mine !== turn) return;
    plan = list; rows(list); const n = (s) => list.filter(f => f.state === s).length, todo = n('add') + n('replace');
    $('#found').hidden = false; $('#found').textContent = seen.names.length ? `Chosen: ${card.name || 'your card'}. It already holds ${seen.names.slice(0, 5).join(', ')}${seen.names.length > 5 ? ` and ${seen.names.length - 5} more` : ''}. None of that will be deleted.` : `Chosen: ${card.name || 'your card'}. It is empty.`;
    $('#wrong').hidden = !seen.wrong.length; $('#wrong').textContent = seen.wrong.length ? `This looks like a folder on your computer, not an SD card: it contains ${seen.wrong[0]}. Choose the card itself.` : '';
    $('#pick').textContent = 'Choose a different card'; $('#pick').className = 'button quiet'; if (seen.wrong.length) { say(''); return; }
    if (!todo) { say('This card already has everything. Nothing to write.'); finish(); return; }
    $('#write').hidden = false; $('#write').textContent = `Write ${count(todo, 'file')} to the card`;
    say(n('replace') ? `${count(n('replace'), 'file')} on the card will be replaced. The old ${n('replace') === 1 ? 'one is' : 'ones are'} kept beside ${n('replace') === 1 ? 'it' : 'them'} with “.old” on the end.` : `Ready. ${size(list.reduce((s, f) => s + (f.state === 'same' ? 0 : f.data.length), 0))} to write.`);
  } catch (e) { if (mine === turn) say(clash(e), true); }
}

/** Links that leave the site open in a new tab, so nobody loses their answers. */
function outward(box) { for (const a of box.querySelectorAll('a[href^="http"]')) { a.target = '_blank'; a.rel = 'noopener'; const s = el('span', { className: 'sr', textContent: ' (opens in a new tab)' }); a.append(s); } }

function finish(zip = false) {
  const r = wanted(), body = $('#next-body'), t = document.createElement('template'); // the text comes from recipes.js, never from the card or from a person's files
  const steps = zip ? ['Unpack the ZIP straight onto the card, so its files are at the top and not inside a new folder.', ...r.steps] : r.steps;
  t.innerHTML = `<ol class="steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol>${r.notes.length ? `<ul class="notes">${r.notes.map(s => `<li>${s}</li>`).join('')}</ul>` : ''}<p class="tried">${r.tried}</p>`;
  body.replaceChildren(t.content); outward(body); $('#next').hidden = false;
}
function lock(on) { busy = on; for (const e of document.querySelectorAll('#work input, #work select, #work button')) e.disabled = on; if (!on) $('#zip').disabled = $('#pick').disabled = waiting(wanted()).length > 0; }

async function choose(handle) {
  if (busy) return; if (handle.kind !== 'directory') return say('That is a file. Choose the card itself.', true);
  if (await handle.requestPermission({ mode: 'readwrite' }) !== 'granted') return say('The browser needs your permission to change the card.', true);
  card = handle; await refresh();
}
$('#pick').addEventListener('click', async () => { try { await choose(await showDirectoryPicker({ id: 'sd-card', mode: 'readwrite' })); } catch (e) { if (e.name !== 'AbortError') say(clash(e), true); } });

$('#write').addEventListener('click', async () => {
  if (!plan) return; const files = plan; lock(true); let at = 0;
  try {
    const done = await write(card, files, (path, n) => { at = n; say(`Writing ${path} (${n + 1} of ${files.length}). Leave the card in.`); }), kept = done.filter(d => d.kept);
    rows(done.map(d => ({ path: d.path, state: 'same' }))); $('#write').hidden = true;
    say(`Done. ${count(done.filter(d => d.state !== 'same').length, 'file')} written and read back to check.${kept.length ? ` Your old ${kept.length === 1 ? 'file is' : 'files are'} still there as ${kept.map(d => d.kept).join(', ')}.` : ''}`); finish(); $('#next').focus(); counted('Write');
  } catch (e) { counted('Fail to write'); say(`${clash(e)} ${at ? `${count(at, 'file')} went through before this.` : 'Nothing was changed.'} It is safe to try again.`, true); }
  finally { lock(false); }
});

$('#zip').addEventListener('click', async () => {
  lock(true); say('Making the ZIP…');
  try {
    const files = await contents(), m = await manifest, used = [...new Set(wanted().files.filter(f => f.file).map(f => m.files[f.file].source))].map(id => m.sources[id]);
    const note = `Made by ${location.origin}/card/\r\n\r\nUnpack everything onto the top of the SD card. This text file is not needed there.\r\n\r\n${used.map(s => `${s.name} ${s.version}\r\nLicence: ${s.licence}, ${location.origin}/files/${s.licenceFile}\r\nSource code: ${s.source}\r\n`).join('\r\n')}`;
    const url = URL.createObjectURL(makeZip([...files, { path: 'ABOUT-THESE-FILES.txt', data: new TextEncoder().encode(note) }])), a = el('a', { href: url, download: answers.card === 'wii' ? 'wii-sd-card.zip' : 'gamecube-sd-card.zip' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); say('The ZIP is in your downloads.'); finish(true); $('#next').focus(); counted('Download ZIP for');
  } catch (e) { say(clash(e), true); } finally { lock(false); }
});

$('#form').addEventListener('submit', e => e.preventDefault());
$('#form').addEventListener('change', e => { answers[e.target.name] = e.target.value; needs(); refresh(); });

// Files the person downloaded themselves.
function needs() {
  $('#needs-list').replaceChildren(...wanted().needs.map(n => {
    const note = el('p', { className: 'hint' }), input = el('input', { type: 'file', accept: n.accept }), box = el('div', { className: 'need' }), got = given.get(n.id); note.setAttribute('role', 'status'); if (got) note.textContent = got.note;
    const links = el('p', {}, el('b', { textContent: n.name }), ` by ${n.by}. `, ...(n.url ? [el('a', { href: n.url, textContent: 'Download it' }), ' or ', el('a', { href: n.about, textContent: 'read about it' })] : [el('a', { href: n.about, textContent: 'Find it in this list' })]), '.');
    input.addEventListener('change', async () => {
      const file = input.files[0]; if (!file) return; given.delete(n.id); note.className = 'hint'; note.textContent = 'Checking…';
      try { given.set(n.id, await check(n, file)); note.textContent = given.get(n.id).note; } catch (e) { note.className = 'box warn'; note.textContent = e.message; }
      refresh();
    });
    box.append(links, el('p', {}, el('label', { className: 'button quiet' }, got ? 'Choose another file' : 'Choose the file', input)), note); return box;
  })); outward($('#needs-list'));
}
async function check(n, file) {
  if (file.size > 32 * 1024 * 1024) throw new Error('That file is too large to be the right one.');
  const data = new Uint8Array(await file.arrayBuffer());
  if (!n.sha256) { if (!/\.(gci|gcs|sav)$/i.test(file.name)) throw new Error('Choose the save itself: a file ending in .gci, .gcs or .sav. Unpack it first if it came in a ZIP.'); return { name: file.name, data, note: `${file.name} will go in MCBACKUP. We cannot check this one for you.` }; }
  const files = readZip(data), need = n.id === 'melee' ? QUESTIONS.find(q => q.id === 'disc').options : null;
  const entries = need ? Object.keys(need).filter(k => k !== 'other').map(k => `DOL-${k}.gci`) : wanted().files.filter(f => f.need === n.id).map(f => f.entry), gone = entries.filter(e => !files.has(e));
  if (gone.length) throw new Error(`That is not ${n.name}: ${gone[0]} is not in it.`);
  const known = await hash(data) === n.sha256; for (const e of entries) await files.get(e)();
  return { files, note: known ? `${file.name} is the version we checked.` : `${file.name} has the right files in it, but it is not the version we checked. It may be newer. Only use it if you got it from the link above.` };
}

$('#program-files').addEventListener('change', async (e) => {
  const problems = [];
  for (const file of e.target.files) try {
    const data = new Uint8Array(await file.arrayBuffer());
    if (/\.dol$/i.test(file.name)) { programs.set(appPath(file.name), data); continue; }
    let n = 0; for (const [name, open] of readZip(data)) { const path = name.includes('/') && appPath(name); if (path) { programs.set(path, await open()); n++; } }
    if (!n) problems.push(`${file.name} has no apps folder in it.`);
  } catch (x) { problems.push(`${file.name}: ${x.message}`); }
  e.target.value = ''; listPrograms(problems); refresh();
});
function listPrograms(problems = []) {
  const names = [...new Set([...programs.keys()].map(p => p.split('/')[1]))];
  $('#program-list').replaceChildren(...names.map(name => { const b = el('button', { type: 'button', className: 'link', textContent: 'Remove' }); b.setAttribute('aria-label', `Remove ${name}`); b.addEventListener('click', () => { for (const p of [...programs.keys()]) if (p.split('/')[1] === name) programs.delete(p); listPrograms(); refresh(); $('#program-files').focus(); }); return el('li', {}, el('code', { textContent: name }), ' ', b); }), ...problems.map(p => el('li', { className: 'box warn', textContent: p })));
}

// A card can also be dragged onto the page. Anything else dropped here is ignored, rather than replacing the page.
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', async e => { e.preventDefault(); const item = [...e.dataTransfer.items].find(i => i.kind === 'file'); if (!item || !canWrite) return; try { const h = await item.getAsFileSystemHandle(); if (h) await choose(h); } catch (x) { say(clash(x), true); } });

$('#work').hidden = false; $('#pick').hidden = !canWrite; $('#unsupported').hidden = canWrite; needs(); refresh();
