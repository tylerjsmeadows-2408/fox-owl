/* Makes the balance app work without internet. Written by tools/make-sw.mjs; do not edit sw.js by hand. */
const CACHE = 'balance-files', FILES = {/*FILES*/};
const names = Object.keys(FILES), base = self.registration.scope, key = f => `${base}@${FILES[f]}/${f}`; // the version is part of the path: the worker of the main app looks through all caches and ignores what follows a “?”
let done = 0, ok = false, bad = false, busy = false;
const tell = async () => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) if (c.url.startsWith(base)) c.postMessage({ balance: { n: done, of: names.length, ok, bad } }); };
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
/** fetch one file and keep it only if it is exactly the version in the list */
async function keep(cache, f) {
  if (await cache.match(key(f))) return;
  for (let t = 0; ; t++) {
    try {
      const r = await fetch(base + f, { cache: t ? 'reload' : 'no-cache' }); if (!r.ok) throw new Error(f + ' ' + r.status); const b = await r.arrayBuffer();
      if (!hex(await crypto.subtle.digest('SHA-256', b)).startsWith(FILES[f])) throw new Error(f + ' is another version');
      await cache.put(key(f), new Response(b, { headers: { 'content-type': r.headers.get('content-type') || 'application/octet-stream', 'content-length': b.byteLength } })); return;
    } catch (e) { if (t >= 2) throw e; await new Promise(r => setTimeout(r, 800 * (t + 1))); }
  }
}
async function fill() {
  const cache = await caches.open(CACHE), todo = names.slice(); done = 0; bad = false; busy = true; let told = 0;
  const work = async () => { while (todo.length) { await keep(cache, todo.shift()); done++; if (Date.now() - told > 400) { told = Date.now(); tell(); } } };
  try { await Promise.all([work(), work(), work(), work()]); ok = true; } catch (e) { bad = true; throw e; } finally { busy = false; await tell(); }
}
self.addEventListener('install', e => e.waitUntil(fill()));
// a new version waits until the app has been closed, so that one visit never mixes two versions
self.addEventListener('activate', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), want = new Set(names.map(key)); for (const r of await cache.keys()) if (!want.has(r.url)) await cache.delete(r); ok = true; await self.clients.claim(); await tell();
})()));
// the page asks how much is saved
self.addEventListener('message', e => { if (e.data === 'balance?') e.waitUntil((async () => {
  if (!busy) { const have = new Set((await (await caches.open(CACHE)).keys()).map(r => r.url)); done = names.filter(f => have.has(key(f))).length; ok = done === names.length; }
  await tell(); if (!ok && !busy) await fill().catch(() => {}); // something is missing (storage was cleared, or the first visit was cut short): fetch the rest
})()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(base)) return;
  let f = decodeURIComponent(u.href.slice(base.length).split(/[?#]/)[0]); if (!f) f = 'index.html'; if (!FILES[f]) return;
  e.respondWith((async () => (await (await caches.open(CACHE)).match(key(f))) || fetch(e.request))());
});
