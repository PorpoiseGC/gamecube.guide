// Builds the site and shows it at http://localhost:8790. PORT changes the port.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import './build.mjs';
const dist = fileURLToPath(new URL('../dist', import.meta.url)), port = Number(process.env.PORT) || 8790;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'text/xml' };
const rules = (await readFile(join(dist, '_headers'), 'utf8')).split('\n').filter(l => /^\s+\S/.test(l)).map(l => l.trim().split(/:\s(.*)/s).slice(0, 2)); // the same security rules as the real site
createServer(async (q, r) => {
  let path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (path.endsWith('/')) path += 'index.html'; else if (!extname(path)) path += '/index.html';
  for (const [k, v] of rules) r.setHeader(k, v); r.setHeader('Cache-Control', 'no-store');
  try { const body = await readFile(join(dist, path)); r.setHeader('Content-Type', TYPES[extname(path)] || 'application/octet-stream'); r.end(body); }
  catch { r.statusCode = 404; r.setHeader('Content-Type', TYPES['.html']); r.end(await readFile(join(dist, '404.html'))); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
