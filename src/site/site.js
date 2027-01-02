// Small additions to every page. Everything written on the site can be read without them.
const $ = (s, from = document) => from.querySelector(s), all = (s, from = document) => [...from.querySelectorAll(s)];

// ---- counting what people do, with Fathom, by name only. The name says which product and which part of the site, because Fathom cannot split an event by page. Cubeaway and the card tool use window.count too ----
window.count = (what) => { const send = () => window.fathom?.trackEvent?.(what); if (document.readyState === 'complete') send(); else addEventListener('load', send, { once: true }); };
const PLACES = [['/explore/install/', 'an install link'], ['/explore/', 'Cubeaway'], ['/guide/', 'the Guide']], GOODS = { picoloader: 'PicoLoaderLB', sd2sp2: 'SD2SP2', eth2sp1: 'ETH2SP1' };
const pressed = (e) => { const a = e.target.closest?.('a[href]'); if (!a) return; const shop = a.hostname === 'www.laserbear.net' && a.pathname.startsWith('/discount/'), good = a.dataset.good || (shop && (Object.entries(GOODS).find(([k]) => a.search.includes(k)) || [, 'something'])[1]); if (good) window.count(`${shop ? 'Buy' : 'Visit'} ${good} from ${(PLACES.find(([p]) => location.pathname.startsWith(p)) || [, 'another page'])[1]}`); };
addEventListener('click', pressed, true); addEventListener('auxclick', e => { if (e.button === 1) pressed(e); }, true);
// People who come from Laser Bear: by the tag on the links we gave them, or by the address they came from.
{ let from = ''; try { from = new URL(document.referrer).hostname; } catch { /* typed in, or the browser does not say */ } if (/(^|\.)laserbear\.net$/.test(from) || new URLSearchParams(location.search).get('utm_source') === 'laserbear') window.count(`Laser Bear visitor on ${GOODS[document.documentElement.dataset.guide] ? `${GOODS[document.documentElement.dataset.guide]} guide` : location.pathname.startsWith('/explore/') ? 'Cubeaway' : 'another page'}`); }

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
  const found = pages.map(p => { const title = p.t.toLowerCase(), heads = p.h.map(h => h[0].toLowerCase()), text = p.x.toLowerCase(); let score = 0; for (const w of words) { const s = title.includes(w) || p.s.toLowerCase() === w ? 10 : heads.some(h => h.includes(w)) ? 5 : text.includes(w) ? 1 : 0; if (!s) return null; score += s; } const hits = heads.map(h => words.filter(w => h.includes(w)).length), i = hits.indexOf(Math.max(1, ...hits)), from = Math.max(0, text.indexOf(words[0]) - 40), at = from && text.indexOf(' ', from) + 1; return { p, score, head: i >= 0 && !words.every(w => title.includes(w)) ? p.h[i] : null, bit: p.x.slice(at, at + 130) }; }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 8);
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

// ---- films: our own controls, below the picture, because the browser's cover the captions. Without this script the browser's are there ----
const SIGNS = { play: 'M7 4.5v15l12.5-7.5z', pause: 'M6 4.5h4v15H6zM14 4.5h4v15h-4z', sound: 'M3.5 9.5v5H7l5 4.5V5L7 9.5zM15.3 8.6a4.8 4.8 0 0 1 0 6.8M17.9 6a8.5 8.5 0 0 1 0 12', silent: 'M3.5 9.5v5H7l5 4.5V5L7 9.5zM16 9.5l5 5M21 9.5l-5 5', full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', small: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5' };
const minutes = (s) => Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
for (const v of all('.film')) {
  const box = v.parentElement, bar = document.createElement('div'), silent = v.muted; v.controls = false; bar.className = 'film-bar';
  const button = (says, act, sign) => { const b = document.createElement('button'), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.append(p); b.type = 'button'; b.append(s); b.show = (name, words) => { p.setAttribute('d', SIGNS[name]); b.dataset.sign = name; b.setAttribute('aria-label', words); b.title = words; }; b.show(sign, says); b.addEventListener('click', act); return b; };
  const slider = (says, max, step) => { const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = max; r.step = step; r.value = 0; r.setAttribute('aria-label', says); r.put = (x) => { r.value = x; r.style.setProperty('--done', `${100 * x / (Number(r.max) || 1)}%`); }; return r; };
  const turn = () => { if (v.paused) v.play().catch(() => {}); else v.pause(); }, start = button('Play the film', turn, 'play'), play = button('Play', turn, 'play'), at = slider('Place in the film', 1, .01), time = document.createElement('span'); start.className = 'film-start'; time.className = 'film-time'; at.classList.add('film-at');
  let held = false; const show = () => { if (!held) at.put(v.currentTime); at.setAttribute('aria-valuetext', `${minutes(v.currentTime)} of ${minutes(v.duration)}`); time.textContent = `${minutes(v.currentTime)} / ${minutes(v.duration)}`; };
  const follow = () => { show(); if (!v.paused) requestAnimationFrame(follow); };
  v.addEventListener('loadedmetadata', () => { at.max = v.duration; show(); }); for (const e of ['timeupdate', 'seeked']) v.addEventListener(e, show); if (v.readyState) at.max = v.duration;
  v.addEventListener('play', () => { start.hidden = true; play.show('pause', 'Pause'); for (const o of all('.film')) if (o !== v) o.pause(); follow(); }); v.addEventListener('pause', () => play.show('play', 'Play'));
  at.addEventListener('input', () => { held = true; v.currentTime = Number(at.value); start.hidden = true; at.put(at.value); }); at.addEventListener('change', () => { held = false; }); v.addEventListener('click', turn);
  bar.append(play, at, time);
  if (silent) { const no = document.createElement('span'); no.className = 'film-time'; no.textContent = 'No sound'; bar.append(no); }
  else { const mute = button('Turn the sound off', () => { if (v.muted || !v.volume) { v.muted = false; v.volume ||= 1; } else v.muted = true; }, 'sound'), loud = slider('Volume', 1, .05); loud.className = 'film-loud'; loud.put(1); loud.addEventListener('input', () => { v.volume = Number(loud.value); v.muted = false; }); v.addEventListener('volumechange', () => { const off = v.muted || !v.volume; mute.show(off ? 'silent' : 'sound', off ? 'Turn the sound on' : 'Turn the sound off'); loud.put(off ? 0 : v.volume); }); bar.append(mute, loud); }
  if (box.requestFullscreen || v.webkitEnterFullscreen) { const full = button('Full screen', () => { if (document.fullscreenElement) document.exitFullscreen(); else if (box.requestFullscreen) box.requestFullscreen(); else v.webkitEnterFullscreen(); }, 'full'); document.addEventListener('fullscreenchange', () => { const on = document.fullscreenElement === box; full.show(on ? 'small' : 'full', on ? 'Leave full screen' : 'Full screen'); }); bar.append(full); }
  box.classList.add('ready'); v.after(start, bar); show();
}

// ---- videos: YouTube is asked for nothing until someone presses play. Without this script they are links to YouTube ----
for (const a of all('.video')) a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault();
  const box = document.createElement('div'), frame = document.createElement('iframe'); box.className = 'video'; frame.src = `https://www.youtube-nocookie.com/embed/${a.dataset.video}?autoplay=1&rel=0&playsinline=1`; frame.title = a.dataset.name; frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; frame.referrerPolicy = 'strict-origin-when-cross-origin'; box.append(frame); a.replaceWith(box); frame.focus(); });

// ---- old links: Cubeaway used to be the home page ----
if (location.pathname === '/' && /^#(explore|guide)(\/|$)/.test(location.hash)) location.replace('/explore/' + location.hash);
