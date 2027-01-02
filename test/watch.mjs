// Notes everything a browser says about the pages it opens: every console message of any kind, errors in scripts, and requests that fail. Our pages log nothing, so anything here is a fault.
export function watch(context, bad) {
  const where = (url) => { try { const u = new URL(url); return u.pathname + u.hash; } catch { return 'unknown page'; } };
  context.on('console', m => bad.push(`${where(m.page()?.url() ?? m.location().url)}: console ${m.type()}: ${m.text()}`));
  context.on('weberror', e => bad.push(`${where(e.page()?.url())}: ${e.error().message}`));
  context.on('requestfailed', r => { const why = r.failure()?.errorText; if (why !== 'net::ERR_ABORTED') bad.push(`${where(r.url())}: request failed: ${why}`); }); // leaving a page stops what it was still loading
  context.on('response', r => { if (r.status() >= 400) bad.push(`${where(r.url())}: answered ${r.status()}`); });
  return context;
}
