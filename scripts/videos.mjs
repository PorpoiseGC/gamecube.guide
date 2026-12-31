// Our videos, which are on YouTube. A page shows only a picture until someone presses play, so YouTube learns nothing about people who do not. A video without an address in data/videos.json is left out, and the page looks as if it was never there.
import { readFileSync } from 'node:fs';

const all = JSON.parse(readFileSync(new URL('../data/videos.json', import.meta.url)));
// VIDEOS="card=jNQXAC9IVRw" tries a page with any video, before ours is on YouTube.
for (const [, name, id] of (process.env.VIDEOS || '').matchAll(/(\w+)=([\w-]+)/g)) { if (!all[name]) throw new Error(`There is no video called ${name} in data/videos.json`); all[name].youtube = id; }
for (const [name, v] of Object.entries(all)) if (v.youtube && !/^[\w-]{11}$/.test(v.youtube)) throw new Error(`data/videos.json: "${v.youtube}" is not the ID of a YouTube video. For ${name}, use the 11 characters after "v=" in its address.`);
/** The names of the videos that are on YouTube. */
export const ready = Object.keys(all).filter(name => all[name].youtube);

const find = (name) => all[name] || (() => { throw new Error(`There is no video called ${name} in data/videos.json`); })(), watch = (v) => `https://www.youtube.com/watch?v=${v.youtube}`, length = (v) => `${Math.floor(v.seconds / 60)}:${String(v.seconds % 60).padStart(2, '0')}`;
// Without JavaScript this is a link to YouTube. site.js turns it into a player.
const block = (v, name) => `<a class="video" href="${watch(v)}" data-video="${v.youtube}" data-name="${v.name}" target="_blank" rel="noopener"><img src="/pictures/videos/${name}.webp" width="1280" height="720" alt="" loading="lazy"><span class="video-start"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg></span><span class="video-name"><span class="sr">Play the video: ${v.name}, </span>${length(v)}<span class="sr">,</span> <small>from YouTube</small></span></a>`;

/** Fills in <!-- video: name --> in a page. What stands between it and <!-- /video --> is shown while there is no video. */
export const inPage = (html) => html.replace(/<!-- video: (\w+) -->(?:\n|((?!\n)[\s\S]*?)<!-- \/video -->)/g, (_, name, instead = '') => find(name).youtube ? block(find(name), name) : instead);
/** In Markdown the same mark becomes a link, which is what programs read. */
export const inMarkdown = (text) => text.replace(/^<!-- video: (\w+) -->\n+/gm, (_, name) => find(name).youtube ? `[Watch: ${find(name).name} (${length(find(name))})](${watch(find(name))})\n\n` : '');
/** And that link becomes a video on the page made from it. */
export const fromLinks = (html) => ready.reduce((h, name) => h.replace(new RegExp(`<p><a href="https://www\\.youtube\\.com/watch\\?v=${all[name].youtube}"[^>]*>Watch: ${all[name].name.replaceAll('’', "['’]")} [\\s\\S]*?</a></p>`), () => block(all[name], name)), html);
