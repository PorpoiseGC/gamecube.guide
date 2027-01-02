// Takes the pictures of the model that the site uses, with Chrome, from the built Cubeaway page. Run it after the model changes, then look at them: node scripts/pictures.mjs
// The console's lettering is hidden, so no picture of ours looks like an official one.
import { createServer } from 'node:http'; import { execFileSync } from 'node:child_process'; import { existsSync, copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs'; import { extname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { chromium } from 'playwright-core';
const root = fileURLToPath(new URL('..', import.meta.url)), dist = join(root, 'dist'), icons = join(root, 'src/explore'), pictures = join(root, 'src/assets/pictures'), work = join(root, '.cache/pictures'); for (const d of [icons, pictures, work]) mkdirSync(d, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer((q, r) => { const p = new URL(q.url, 'http://x').pathname, f = join(dist, p.endsWith('/') ? `${p}index.html` : p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }); await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), at = `http://127.0.0.1:${server.address().port}/explore/`;
const webp = (from, to, q = 84) => { execFileSync('cwebp', ['-quiet', '-q', q, '-alpha_q', '90', join(work, from), '-o', to]); };
async function open(size, scale, colorScheme, hash = '#explore/') { const c = await browser.newContext({ viewport: size, deviceScaleFactor: scale, colorScheme }), p = await c.newPage(); await c.route(/usefathom\.com/, r => r.fulfill({ body: '' })); await p.goto(at + hash); await p.waitForFunction(() => window.ready && !document.getElementById('boot'), null, { timeout: 40000 }); await p.evaluate(() => { gc.root.traverse(m => { if (/:(ink|inkGrey|shellInk|emboss)$/.test(m.name)) m.visible = false; }); stage.draw(); }); return p; }
const bare = (p, back) => p.addStyleTag({ content: `.bar,aside,#stagebar,#tip,#boot,#share{display:none!important}body{display:block!important;padding:0!important}#view{height:100vh!important}html,body,#view{background:${back}!important}` });
const look = (p, eye, to) => p.evaluate(([eye, to]) => { stage.controls.enableDamping = false; stage.controls.target.set(...to); stage.camera.position.set(...eye); stage.controls.update(); stage.draw(); }, [eye, to]);

try {
  await Promise.all([
    (async () => { const p = await open({ width: 560, height: 560 }, 2, 'light'); await bare(p, 'transparent'); await p.evaluate(() => { stage.floor.visible = false; gc.explode(0.36); }); await look(p, [292, 262, 462], [0, 84, 0]); await p.waitForTimeout(900); await p.screenshot({ path: join(work, 'apart.png'), omitBackground: true }); webp('apart.png', join(pictures, 'apart.webp')); await p.context().close(); })(),
    ...['light', 'dark'].map(async (scheme) => { const p = await open({ width: 1280, height: 800 }, 1.5, scheme); await p.locator('#explode').fill('0.4'); await p.addStyleTag({ content: '.bar{display:none!important}body{padding:0!important}' }); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(1300); await p.screenshot({ path: join(work, `${scheme}.png`) }); webp(`${scheme}.png`, join(pictures, `cubeaway-${scheme}.webp`), 80); if (scheme === 'light') await p.screenshot({ path: join(icons, 'screen-wide.jpg'), type: 'jpeg', quality: 82, scale: 'css' }); await p.context().close(); }),
    (async () => { const p = await open({ width: 390, height: 844 }, 2, 'light', '#guide/picoloader/12'); await p.waitForTimeout(1300); await p.screenshot({ path: join(icons, 'screen-phone.jpg'), type: 'jpeg', quality: 80 }); await p.context().close(); })(),
    (async () => {
      const p = await open({ width: 1200, height: 630 }, 1, 'light'); await bare(p, 'var(--back,#e6e8ec)'); await p.evaluate(() => gc.explode(0.42)); await look(p, [330, 300, 560], [0, 82, 0]); await p.waitForTimeout(900); await p.screenshot({ path: join(icons, 'share.jpg'), type: 'jpeg', quality: 86 });
      await p.evaluate(() => { gc.explode(0); stage.floor.visible = false; });
      for (const [file, size, back, far] of [['icon-512.png', 512, '#0f0d1c', 1.3], ['icon-192.png', 192, '#0f0d1c', 1.3], ['apple-touch-icon.png', 180, '#0f0d1c', 1.15], ['favicon-96.png', 96, 'transparent', 0.93]]) { await p.setViewportSize({ width: size, height: size }); await p.evaluate(b => document.documentElement.style.setProperty('--back', b), back); await look(p, [230 * far, 51 + 184 * far, 400 * far], [0, 51, 0]); await p.waitForTimeout(400); await p.screenshot({ path: join(icons, file), omitBackground: true }); }
      for (const f of ['favicon-96.png', 'apple-touch-icon.png']) copyFileSync(join(icons, f), join(root, 'src/assets', f)); // the logo and favicon of the whole site
      await p.context().close();
    })(),
  ]);
} finally { await browser.close(); server.close(); rmSync(work, { recursive: true }); }
console.log('Pictures taken');
