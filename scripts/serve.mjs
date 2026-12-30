// Builds the site and shows it at http://localhost:8790. PORT changes the port. It follows the same rules as the real host: the headers in _headers, the addresses in _redirects, and Markdown for programs that ask for it.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { markdownPath, wantsMarkdown } from '../src/worker.js';
if (!process.env.BUILT) await import('./build.mjs'); // BUILT=1 shows what is already in dist/
const dist = fileURLToPath(new URL('../dist', import.meta.url)), port = Number(process.env.PORT) || 8790;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.xml': 'text/xml', '.webmanifest': 'application/manifest+json' };
const rules = (await readFile(join(dist, '_headers'), 'utf8')).split(/\n(?=\/)/).map(b => { const [path, ...lines] = b.trim().split('\n'); return { path: path.replace(/\*$/, ''), lines: lines.map(l => l.trim()).filter(Boolean) }; });
const moved = new Map((await readFile(join(dist, '_redirects'), 'utf8')).trim().split('\n').map(l => l.split(' ').slice(0, 2))), docs = JSON.parse(await readFile(new URL('../data/sections.json', import.meta.url))).map(s => `/${s.id}/`).concat(JSON.parse(await readFile(new URL('../data/projects.json', import.meta.url))).map(p => `/${p.id}/docs/`), JSON.parse(await readFile(new URL('../data/libraries.json', import.meta.url))).map(p => `/${p.id}/`));
const quiet = (html) => process.env.COUNT ? html : html.toString().replace(/<!-- Fathom[\s\S]*?\/ Fathom -->/, ''); // a look at your own copy is not a visit
createServer(async (q, r) => {
  const { pathname } = new URL(q.url, 'http://x'); let path = normalize(decodeURIComponent(pathname));
  for (const { path: at, lines } of rules) if (path.startsWith(at)) for (const l of lines) { if (l.startsWith('! ')) r.removeHeader(l.slice(2)); else { const [k, v] = l.split(/:\s(.*)/s); r.setHeader(k, v); } } r.removeHeader('Strict-Transport-Security'); r.setHeader('Cache-Control', 'no-store');
  if (moved.has(path)) { r.writeHead(301, { Location: moved.get(path) }); return r.end(); }
  if (docs.some(d => path.startsWith(d))) { r.setHeader('Vary', 'Accept'); const to = wantsMarkdown(q.headers.accept) && markdownPath(path); if (to) try { const body = await readFile(join(dist, to)); r.setHeader('Content-Type', TYPES['.md']); r.setHeader('Content-Location', to); return r.end(body); } catch { /* there is no such page: answer as usual */ } }
  if (path.endsWith('/')) path += 'index.html'; else if (!extname(path)) path += '/index.html';
  try { let body = await readFile(join(dist, path)); if (path.endsWith('.html')) body = quiet(body); r.setHeader('Content-Type', TYPES[extname(path)] || 'application/octet-stream');
    const part = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''); r.setHeader('Accept-Ranges', 'bytes'); // jumping to a place in a film asks for a part of it
    if (part && Number(part[1]) < body.length) { const from = Number(part[1]), to = Math.min(part[2] ? Number(part[2]) : Infinity, body.length - 1); r.writeHead(206, { 'Content-Range': `bytes ${from}-${to}/${body.length}` }); return r.end(body.subarray(from, to + 1)); }
    r.end(body); }
  catch { r.statusCode = 404; r.setHeader('Content-Type', TYPES['.html']); r.end(quiet(await readFile(join(dist, '404.html')))); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
