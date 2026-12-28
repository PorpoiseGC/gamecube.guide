// Cubeaway used to be the whole site and kept a copy of itself here. This clears that copy and steps aside. Cubeaway now keeps its own under /explore/.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const n of await caches.keys()) if (n.startsWith('site-')) await caches.delete(n); await self.registration.unregister(); for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url); })()));
