// Tries the videos in Chrome, with a stand-in from YouTube in place of ours: nothing is asked of YouTube before a click, the player is allowed by the site's own rules, and a page without a video looks as before. Run: node test/videos.mjs. It needs the internet, and writes dist/ again at the end.
import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { mkdirSync, readFileSync } from 'node:fs'; import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname, ID = 'jNQXAC9IVRw', PAGES = { '/': 2, '/porpoise/': 1, '/card/': 1, '/guide/sd-card/': 1 }, build = (VIDEOS) => execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, env: { ...process.env, VIDEOS } });
assert.throws(() => execFileSync(process.execPath, ['scripts/videos.mjs'], { cwd: root, env: { ...process.env, VIDEOS: 'card=short' }, stdio: 'pipe' }), /is not the ID of a YouTube video/);
build(['trailer', 'cubeaway', 'porpoise', 'card'].map(n => `${n}=${ID}`).join()); process.env.BUILT = 1; process.env.PORT ||= '8792'; await import('../scripts/serve.mjs'); mkdirSync(root + 'test/shots', { recursive: true });
const at = `http://localhost:${process.env.PORT}`, browser = await chromium.launch({ channel: 'chrome' });
try {
  await Promise.all([[1280, 900, 'light'], [375, 760, 'dark']].map(async ([width, height, colorScheme]) => {
    const page = await browser.newPage({ viewport: { width, height }, colorScheme }), asked = [], wrong = []; page.on('request', r => /youtube|google|ytimg/.test(new URL(r.url()).hostname) && asked.push(r.url())); page.on('console', m => m.type() === 'error' && /Content Security|Refused/.test(m.text()) && m.location().url.startsWith(at) && wrong.push(m.text())); page.on('pageerror', e => wrong.push(e.message));
    for (const [path, count] of Object.entries(PAGES)) {
      await page.goto(at + path); assert.equal(await page.locator('a.video').count(), count, path); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} is too wide at ${width}`);
      for (const v of await page.locator('a.video img').all()) { await v.scrollIntoViewIfNeeded(); await page.waitForFunction(i => i.complete && i.naturalWidth === 1280, await v.elementHandle()); }
      assert.deepEqual(asked, [], `${path} asked YouTube before a click`); await page.locator('a.video').first().scrollIntoViewIfNeeded(); await page.screenshot({ path: `${root}test/shots/video${path.replaceAll('/', '-')}${width}.png`, fullPage: path !== '/card/' });
    }
    await page.locator('a.video').first().focus(); await page.keyboard.press('Enter'); const player = page.frameLocator('.video iframe'); await player.locator('video').waitFor({ timeout: 20000 }); assert.equal(await page.evaluate(() => document.activeElement.tagName), 'IFRAME');
    const says = await player.locator('.ytp-error').count(); await page.waitForTimeout(3000); const seconds = await player.locator('video').evaluate(v => v.currentTime); await page.screenshot({ path: `${root}test/shots/video-playing-${width}.png` }); assert.equal(says, 0, 'YouTube shows an error'); console.log(`${width} px: the player is at ${seconds.toFixed(1)} s`); assert.deepEqual(wrong, []); assert.ok(asked.every(u => !/^https:\/\/www\.youtube\.com\/embed/.test(u))); await page.close();
  }));
  const plain = await (await browser.newContext({ javaScriptEnabled: false })).newPage(); await plain.goto(at + '/card/'); assert.equal(await plain.locator('a.video').getAttribute('href'), `https://www.youtube.com/watch?v=${ID}`);
  assert.match(readFileSync(root + 'dist/guide/sd-card.md', 'utf8'), /^\[Watch: .*\]\(https:\/\/www\.youtube\.com\/watch/m); assert.match(readFileSync(root + 'dist/about/index.html', 'utf8'), /unless you play a video/); console.log('Videos: ok');
} finally { await browser.close(); build(''); }
process.exit(0);
