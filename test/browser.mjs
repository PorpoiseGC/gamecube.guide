// Tries the real page in Chrome: every route, the ZIP, and writing to a card. MELEE and CONTENTBOMB are paths to those two downloads, for the Wii route. CARD=/Volumes/NAME also checks that Chrome can open a real card.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
process.env.PORT ||= '8791'; await import('../scripts/serve.mjs');
const base = `http://localhost:${process.env.PORT}`, shots = new URL('shots/', import.meta.url).pathname; mkdirSync(shots, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'chrome-'));
const context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: !process.env.SHOW, acceptDownloads: true, viewport: { width: 1280, height: 900 } });
const problems = [], page = await context.newPage(); page.on('pageerror', e => problems.push(e.message)); page.on('console', m => m.type() === 'error' && problems.push(m.text()));
const zip = async (name) => { const [d] = await Promise.all([page.waitForEvent('download'), page.click('#zip')]), to = join(mkdtempSync(join(tmpdir(), 'got-')), name); await d.saveAs(to); return execFileSync('unzip', ['-Z1', to]).toString().trim().split('\n'); };

await page.goto(base + '/card/'); await page.waitForSelector('#plan li'); await page.screenshot({ path: shots + 'gamecube.png', fullPage: true });
assert.deepEqual(await zip('a.zip'), ['ipl.dol', 'swiss/patches/apploader.img', 'ABOUT-THESE-FILES.txt']); assert.ok(await page.isVisible('#next'));
await page.setInputFiles('#program-files', { name: 'My Game.dol', mimeType: 'application/octet-stream', buffer: Buffer.from('test') }); await page.waitForSelector('#program-list li'); assert.ok((await zip('b.zip')).includes('apps/my-game/default.dol'));

if (process.env.MELEE && process.env.CONTENTBOMB) {
  await page.goto(base + '/card/?card=wii&hbc=no'); assert.ok(await page.isDisabled('#zip')); await page.screenshot({ path: shots + 'wii.png', fullPage: true });
  const inputs = page.locator('#needs input'); await inputs.nth(0).setInputFiles(process.env.MELEE); await page.waitForSelector('#needs .warn'); // the wrong file is refused
  await inputs.nth(0).setInputFiles(process.env.CONTENTBOMB); await inputs.nth(1).setInputFiles(process.env.MELEE); await page.waitForFunction(() => !document.querySelector('#zip').disabled);
  assert.deepEqual((await zip('w.zip')).sort(), ['ABOUT-THESE-FILES.txt', 'MCBACKUP/DOL-GALE-0-02.gci', 'MCBACKUP/gekkoboot_memcard.gci', 'apps/gcmm/boot.dol', 'apps/gcmm/icon.png', 'apps/gcmm/meta.xml', 'boot.elf', 'private/wii/title/A000/content.bin', 'private/wii/title/A001/content.bin', 'private/wii/title/A002/content.bin'].sort());
  console.log('Wii card: ok');
}

// Chrome asks a person before a page may change a real folder, so this part uses Chrome's own private storage as the card. The page uses the same file functions on both. A real card still has to be tried by hand: see the README.
await page.addInitScript(() => { window.showDirectoryPicker = () => navigator.storage.getDirectory(); });
const onCard = (path) => page.evaluate(async (path) => { let d = await navigator.storage.getDirectory(); const parts = path.split('/'), name = parts.pop(); for (const p of parts) d = await d.getDirectoryHandle(p); const b = await (await (await d.getFileHandle(name)).getFile()).arrayBuffer(); return [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join(''); }, path);
await page.goto(base + '/card/'); await page.evaluate(async () => { const d = await navigator.storage.getDirectory(), w = await (await d.getFileHandle('ipl.dol', { create: true })).createWritable(); await w.write('an older file'); await w.close(); });
const old = await onCard('ipl.dol'), want = JSON.parse(readFileSync(new URL('../data/sources.json', import.meta.url))).swiss.take;
await page.click('#pick'); await page.waitForSelector('#write:not([hidden])'); assert.match(await page.textContent('#status'), /1 file on the card will be replaced/); await page.screenshot({ path: shots + 'ready.png', fullPage: true });
await page.click('#write'); await page.waitForSelector('#next:not([hidden])'); assert.match(await page.textContent('#status'), /^Done\. 2 files/); await page.screenshot({ path: shots + 'done.png', fullPage: true });
assert.equal(await onCard('ipl.dol'), want['swiss/ipl.dol'].sha256); assert.equal(await onCard('swiss/patches/apploader.img'), want['swiss/apploader.img'].sha256); assert.equal(await onCard('ipl.dol.old'), old);
await page.goto(base + '/card/'); await page.click('#pick'); await page.waitForFunction(() => /already has everything/.test(document.querySelector('#status').textContent)); console.log('Writing a card: ok');

// If a real card or disk image is given, check that Chrome lets the page open its top folder. Nothing is written to it.
if (process.env.CARD) {
  await page.goto(base + '/card/'); await page.evaluate(() => addEventListener('drop', async e => { window.got = (await e.dataTransfer.items[0].getAsFileSystemHandle()).name; }, true)); const cdp = await context.newCDPSession(page);
  for (const type of ['dragEnter', 'dragOver', 'drop']) await cdp.send('Input.dispatchDragEvent', { type, x: 300, y: 300, data: { items: [], files: [process.env.CARD], dragOperationsMask: 1 } });
  await page.waitForFunction(() => window.got); console.log('Chrome opened', await page.evaluate(() => window.got));
}

// A browser that cannot write to folders gets the ZIP.
const plain = await context.newPage(); await plain.addInitScript(() => { delete window.showDirectoryPicker; }); await plain.goto(base + '/card/'); await plain.waitForSelector('#unsupported:not([hidden])'); assert.ok(await plain.isHidden('#pick')); await plain.close();

await page.setViewportSize({ width: 375, height: 800 }); for (const p of ['/', '/card/', '/files/', '/nowhere']) { await page.goto(base + p); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${p} is too wide on a phone`); await page.screenshot({ path: `${shots}phone${p.replaceAll('/', '-')}.png`, fullPage: true }); }
await page.emulateMedia({ colorScheme: 'dark' }); await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(base + '/card/'); await page.screenshot({ path: shots + 'dark.png' });
assert.deepEqual(problems.filter(p => !/404/.test(p)), []); await context.close(); console.log('All good'); process.exit(0);
