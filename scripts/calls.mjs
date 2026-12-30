// Makes links of the function calls inside an example. The line "Reference: …" below it says where each one leads, so no name is guessed.
const START = 'Reference: ';
const C_NAME = /(?<!\w)()()()\b([A-Za-z_]\w*)()/g; // the same groups as CALL. In C also constants and types: only names in the line below the example become links
const CALL = /(?<!\bfn )(?:(\bself\.)|(\.)|\b(\w+)::)?\b([a-z_]\w*)(!?)(?=\s*\(|::&lt;)/g;

/** Finds the line below each Rust or C example. Marks its paragraph, and gives the example the names and addresses that count under its heading. */
export function findCalls(tokens) {
  let here = new Map(); const everywhere = new Map();
  tokens.forEach((t, i) => {
    if (t.type === 'heading_open') here = new Map();
    if (t.type !== 'fence' || !/^(rust|c\b)/.test(t.info)) return;
    const line = tokens[i + 2], links = line?.type === 'inline' && line.content.startsWith(START) ? line.children : [];
    if (links.length) tokens[i + 1].attrSet('class', 'calls');
    links.forEach((c, n) => { if (c.type === 'link_open') { const name = links[n + 1].content; here.set(name, c.attrGet('href')); everywhere.set(name, c.attrGet('href')); } });
    t.calls = new Map([...['vec2', 'vec3'].filter(n => everywhere.has(n)).map(n => [n, everywhere.get(n)]), ...here]); t.calls.inC = !t.info.startsWith('rust');
  });
}

/** Takes the highlighted code of an example. A method links only when one type under the heading has it. */
export function linkCalls(code, calls) {
  if (!calls?.size) return code;
  const parts = code.split(/(<[^>]+>)/), quiet = []; let plain = '', hidden = 0;
  const pieces = parts.map((part, i) => { if (i % 2) { if (part.startsWith('</')) hidden -= quiet.pop() || 0; else { const q = /hljs-(comment|string)/.test(part) ? 1 : 0; quiet.push(q); hidden += q; } return { tag: part }; } const at = plain.length; plain += hidden ? ' '.repeat(part.length) : part; return { text: part, at }; });
  const found = [];
  for (const m of plain.matchAll(calls.inC ? C_NAME : CALL)) {
    const [all, self, dot, type, name, mark] = m; if (self) continue;
    const methods = [...calls.keys()].filter(k => k.endsWith(`::${name}`)), full = dot ? methods.length === 1 && methods[0] : type && /^[A-Z]/.test(type) ? `${type}::${name}` : name + mark, to = calls.get(full);
    if (to) found.push([m.index + all.length - name.length - mark.length, m.index + all.length, to]);
  }
  return pieces.map(p => { if (p.tag) return p.tag; let out = '', from = 0; for (const [start, end, to] of found) { const s = start - p.at, e = end - p.at; if (s < 0 || s >= p.text.length) continue; const cut = Math.min(e, p.text.length); out += `${p.text.slice(from, s)}<a href="${to}">${p.text.slice(s, cut)}</a>`; from = cut; } return out + p.text.slice(from); }).join('');
}
