// Small additions to every page. Everything on the site can be read without them.
const menu = document.querySelector('#menu'); if (menu) { const wide = matchMedia('(min-width:900px)'), fit = () => { menu.open = wide.matches; }; fit(); wide.addEventListener('change', fit); }

const box = document.querySelector('#search'), field = box.querySelector('input'), list = box.querySelector('ul'), told = box.querySelector('[role=status]'); let pages;
async function open() { if (box.open) return; box.showModal(); field.focus(); field.select(); try { pages ||= await (await fetch('/search.json')).json(); show(); } catch { told.textContent = 'Search did not load. Check your connection.'; } }
const button = document.querySelector('#search-open'); button.hidden = false; button.addEventListener('click', open);
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); } });
function show() {
  const words = field.value.toLowerCase().split(/\s+/).filter(Boolean); if (!pages || !words.length) { list.replaceChildren(); told.textContent = ''; return; }
  const found = pages.map(p => { const title = p.t.toLowerCase(), heads = p.h.map(h => h[0].toLowerCase()), text = p.x.toLowerCase(); let score = 0; for (const w of words) { const s = title.includes(w) ? 10 : heads.some(h => h.includes(w)) ? 5 : text.includes(w) ? 1 : 0; if (!s) return null; score += s; } const hits = heads.map(h => words.filter(w => h.includes(w)).length), i = hits.indexOf(Math.max(1, ...hits)), from = Math.max(0, text.indexOf(words[0]) - 40), at = from && text.indexOf(' ', from) + 1; return { p, score, head: i >= 0 && !words.every(w => title.includes(w)) ? p.h[i] : null, bit: p.x.slice(at, at + 130) }; }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 8);
  list.replaceChildren(...found.map(({ p, head, bit }) => { const a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('small'); a.href = p.u + (head ? '#' + head[1] : ''); b.textContent = head ? `${p.t}: ${head[0]}` : p.t; s.textContent = `${p.s} · ${bit}…`; a.append(b, s); a.addEventListener('click', () => box.close()); const li = document.createElement('li'); li.append(a); return li; }));
  told.textContent = found.length ? `${found.length} ${found.length === 1 ? 'page' : 'pages'}` : 'Nothing found. Try another word.';
}
field.addEventListener('input', show); box.querySelector('form').addEventListener('submit', e => { e.preventDefault(); list.querySelector('a')?.click(); });
box.querySelector('[data-close]').addEventListener('click', () => box.close());
box.addEventListener('keydown', e => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; const all = [field, ...list.querySelectorAll('a')], i = all.indexOf(document.activeElement); e.preventDefault(); all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus(); });

for (const pre of document.querySelectorAll('article pre')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'copy'; b.textContent = 'Copy'; b.setAttribute('aria-label', 'Copy this code'); b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(pre.querySelector('code').textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Not copied'; } setTimeout(() => { b.textContent = 'Copy'; }, 1500); }); const wrap = document.createElement('div'); wrap.className = 'code'; pre.replaceWith(wrap); wrap.append(pre, b); }
