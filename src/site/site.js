// Small additions to every page. Everything written on the site can be read without them.
const $ = (s, from = document) => from.querySelector(s), all = (s, from = document) => [...from.querySelectorAll(s)];

// ---- light, dark, or whatever the system says ----
const chosen = () => document.documentElement.dataset.theme || 'system', paint = () => all('[data-set-theme]').forEach(b => b.setAttribute('aria-pressed', b.dataset.setTheme === chosen()));
const setTheme = (t) => { if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; paint(); };
for (const b of all('[data-set-theme]')) b.addEventListener('click', () => { const t = b.dataset.setTheme; setTheme(t); try { if (t === 'system') localStorage.removeItem('theme'); else localStorage.setItem('theme', t); } catch { /* not kept, but it works for this page */ } });
addEventListener('storage', e => { if (e.key === 'theme') setTheme(e.newValue); }); for (const t of all('.theme')) t.hidden = false; paint();

// ---- search ----
const box = $('#search'), field = $('input', box), list = $('ul', box), told = $('[role=status]', box), START = ['/guide/', '/card/', '/explore/', '/guide/problems/', '/handbook/making/first-program/']; let pages;
async function open() { if (box.open) return; $('#drawer')?.hidePopover?.(); box.showModal(); field.focus(); field.select(); try { pages ||= await (await fetch('/search.json')).json(); show(); } catch { told.textContent = 'Search did not load. Check your connection.'; } }
const mac = /Mac|iPhone|iPad/.test(navigator.platform); for (const b of all('[data-search]')) { b.hidden = false; b.addEventListener('click', open); const k = $('.key', b); if (k && !mac) k.textContent = 'Ctrl K'; }
addEventListener('keydown', e => { const typing = e.target.closest?.('input,textarea,select,[contenteditable]'); if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing && !box.open && !e.metaKey && !e.ctrlKey && !e.altKey)) { e.preventDefault(); open(); } });
/** Puts text in an element with the searched words marked. */
function mark(el, text, words) { const parts = words.length ? text.split(new RegExp(`(${words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'i')) : [text]; el.append(...parts.map((t, i) => i % 2 ? Object.assign(document.createElement('mark'), { textContent: t }) : t)); return el; }
function row(p, head, bit, words) { const li = document.createElement('li'), a = document.createElement('a'); a.href = p.u + (head ? '#' + head[1] : ''); a.append(mark(document.createElement('b'), head ? `${p.t}: ${head[0]}` : p.t, words), mark(document.createElement('small'), `${p.s} · ${bit}…`, words)); a.addEventListener('click', () => box.close()); li.append(a); return li; }
function show() {
  if (!pages) return; const words = field.value.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) { list.replaceChildren(...START.map(u => pages.find(p => p.u === u)).filter(Boolean).map(p => row(p, null, p.x.slice(0, 110), []))); told.textContent = 'Good places to start'; return; }
  const found = pages.map(p => { const title = p.t.toLowerCase(), heads = p.h.map(h => h[0].toLowerCase()), text = p.x.toLowerCase(); let score = 0; for (const w of words) { const s = title.includes(w) ? 10 : heads.some(h => h.includes(w)) ? 5 : text.includes(w) ? 1 : 0; if (!s) return null; score += s; } const hits = heads.map(h => words.filter(w => h.includes(w)).length), i = hits.indexOf(Math.max(1, ...hits)), from = Math.max(0, text.indexOf(words[0]) - 40), at = from && text.indexOf(' ', from) + 1; return { p, score, head: i >= 0 && !words.every(w => title.includes(w)) ? p.h[i] : null, bit: p.x.slice(at, at + 130) }; }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 8);
  list.replaceChildren(...found.map(f => row(f.p, f.head, f.bit, words))); list.scrollTop = 0; told.textContent = found.length ? `${found.length} ${found.length === 1 ? 'page' : 'pages'}` : 'Nothing found. Try another word.';
}
field.addEventListener('input', show); $('form', box).addEventListener('submit', e => { e.preventDefault(); $('a', list)?.click(); }); $('[data-close]', box).addEventListener('click', () => box.close()); box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; const at = [field, ...all('a', list)], i = at.indexOf(document.activeElement); e.preventDefault(); at[(i + (e.key === 'ArrowDown' ? 1 : -1) + at.length) % at.length].focus(); });

// ---- docs: copy buttons, and where you are on the page ----
const copied = (b, text, say, back) => navigator.clipboard.writeText(text).then(() => true, () => false).then(ok => { b.classList.toggle('copied', ok); say.textContent = ok ? 'Copied' : 'Not copied'; setTimeout(() => { b.classList.remove('copied'); say.textContent = back; }, 1600); });
for (const top of all('.code-top')) { const b = document.createElement('button'), say = document.createElement('span'); b.type = 'button'; say.textContent = 'Copy'; b.setAttribute('aria-live', 'polite'); b.append(say); b.addEventListener('click', () => copied(b, $('code', top.nextElementSibling).textContent, say, 'Copy')); top.append(b); }
for (const b of all('[data-copy]')) { b.hidden = false; const say = $('span', b); let text; const get = () => (text ||= fetch(b.dataset.copy).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })); b.addEventListener('pointerenter', () => get().catch(() => { text = null; })); b.addEventListener('click', async () => { try { await copied(b, await get(), say, 'Copy page'); } catch { text = null; say.textContent = 'Not copied'; } }); }
const marks = new Map(all('.toc li a').map(a => [document.getElementById(decodeURIComponent(a.hash.slice(1))), a]));
if (marks.size) { let due = 0; const look = () => { due = 0; const line = 150, heads = [...marks.keys()], end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4; let now = heads.filter(h => h.getBoundingClientRect().top < line).at(-1) || heads[0]; if (end && heads.at(-1).getBoundingClientRect().top < innerHeight) now = heads.at(-1); for (const [h, a] of marks) { a.classList.toggle('here', h === now); if (h === now) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); } }; addEventListener('scroll', () => { due ||= requestAnimationFrame(look); }, { passive: true }); addEventListener('resize', look); look(); }
const here = $('.docs .drawer [aria-current=page]'), side = $('.docs .drawer'); if (here && side.scrollHeight > side.clientHeight) side.scrollTop = here.offsetTop - side.clientHeight / 2;

// ---- short films: our own button, because the browser's covers the captions ----
for (const v of all('.film')) { const b = document.createElement('button'), say = () => { b.textContent = v.paused ? 'Play' : 'Pause'; }; b.type = 'button'; v.controls = false; b.addEventListener('click', () => { if (v.paused) v.play(); else v.pause(); }); v.addEventListener('play', say); v.addEventListener('pause', say); say(); v.after(b); }

// ---- old links: Cubeaway used to be the home page ----
if (location.pathname === '/' && /^#(explore|guide)(\/|$)/.test(location.hash)) location.replace('/explore/' + location.hash);
