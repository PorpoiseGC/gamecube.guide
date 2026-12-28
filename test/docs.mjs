// Looks at every written page in Chrome: errors, sideways scrolling, search and the menu. Run: node test/docs.mjs
import { spawn } from 'node:child_process'; import { mkdirSync, readFileSync } from 'node:fs'; import { createServer } from 'node:net'; import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname, port = await new Promise(r => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); }), at = `http://localhost:${port}`, bad = [];
const server = spawn(process.execPath, ['scripts/serve.mjs'], { cwd: root, env: { ...process.env, PORT: port }, stdio: ['ignore', 'ignore', 'inherit'] }); mkdirSync(root + 'test/shots', { recursive: true });
try {
  for (let i = 0; i < 100; i++) { if (server.exitCode !== null) throw new Error('The site did not build.'); try { await fetch(at); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const browser = await chromium.launch({ channel: 'chrome' }), urls = ['/', '/files/', '/about/', ...JSON.parse(readFileSync(root + 'dist/search.json')).map(p => p.u)];
  await Promise.all([[1280, 900, 'light'], [375, 760, 'dark']].map(async ([width, height, colorScheme]) => {
    const page = await browser.newPage({ viewport: { width, height }, colorScheme }); let now = '';
    page.on('pageerror', e => bad.push(`${now}: ${e.message}`)); page.on('console', m => m.type() === 'error' && bad.push(`${now}: ${m.text()}`));
    for (now of urls) { await page.goto(at + now); const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) bad.push(`${now}: ${over} px too wide at ${width}`); if (await page.locator('h1').count() !== 1) bad.push(`${now}: needs one h1`); }
    for (const [n, u] of [['home', '/'], ['doc', '/guide/ways-in/'], ['code', '/guide/first-program/']]) { await page.goto(at + u); await page.screenshot({ path: `${root}test/shots/${n}-${width}.png`, fullPage: true }); }
    await page.goto(at + '/guide/'); await page.keyboard.press('ControlOrMeta+k'); await page.fill('#search-field', 'no dol found'); await page.locator('#search li a').first().waitFor({ timeout: 4000 }).catch(() => bad.push('search found nothing')); await page.screenshot({ path: `${root}test/shots/search-${width}.png` }); await page.keyboard.press('Enter'); await page.waitForURL('**/guide/problems/**', { timeout: 4000 }).catch(() => bad.push('search did not open the page'));
  }));
  await browser.close();
} finally { server.kill(); }
console.log(bad.length ? [...new Set(bad)].join('\n') : 'All pages good'); process.exit(bad.length ? 1 : 0);
