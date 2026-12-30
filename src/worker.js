// Answers with the Markdown of a page when a program asks for it with "Accept: text/markdown". People get the page as usual. The same function runs in scripts/serve.mjs, so it can be tried on your own computer.

/** True if the caller names Markdown and likes it at least as much as HTML. A plain "anything" does not count. */
export function wantsMarkdown(accept) {
  const q = {}; for (const part of (accept || '').toLowerCase().split(',')) { const [type, ...rest] = part.split(';').map(s => s.trim()), at = rest.find(r => r.startsWith('q=')), n = at ? Number(at.slice(2)) : 1; q[type] = Number.isNaN(n) ? 0 : n; }
  return (q['text/markdown'] || 0) > 0 && q['text/markdown'] >= (q['text/html'] ?? 0);
}

/** /guide/ becomes /guide/index.md, /porpoise/docs/ becomes /porpoise/docs/index.md, and /guide/ways-in/ becomes /guide/ways-in.md. The end of /libogc/releases/v3.2.0/ is no file type. */
export const markdownPath = (path) => { const bare = path.replace(/\/$/, ''); return /\.[a-z]\w*$/i.test(bare) ? null : /^\/([^/]+|(porpoise|gcdev)\/docs)$/.test(bare) ? `${bare}/index.md` : `${bare}.md`; };

export default {
  async fetch(request, env) {
    const url = new URL(request.url), to = (request.method === 'GET' || request.method === 'HEAD') && wantsMarkdown(request.headers.get('Accept')) && markdownPath(url.pathname);
    if (to) { const found = await env.ASSETS.fetch(new Request(new URL(to, url), { method: request.method })); if (found.ok) { const r = new Response(found.body, found); r.headers.set('Content-Type', 'text/markdown; charset=utf-8'); r.headers.set('Content-Location', to); r.headers.set('Vary', 'Accept'); return r; } }
    const page = await env.ASSETS.fetch(request), r = new Response(page.body, page); r.headers.append('Vary', 'Accept'); return r;
  },
};
