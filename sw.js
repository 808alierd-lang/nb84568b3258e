// Service worker: everything is cached so the pack runs in airplane mode.
const VERSION = '87acb4810d';
const CORE = ["./","app.css","app.js","data.json","index.html","manifest.webmanifest","q.js","store.js","util.js","vis.js","fonts/atkinson-hyperlegible-next-italic-latin-ext.woff2","fonts/atkinson-hyperlegible-next-italic-latin.woff2","fonts/atkinson-hyperlegible-next-normal-latin-ext.woff2","fonts/atkinson-hyperlegible-next-normal-latin.woff2","fonts/bricolage-grotesque-normal-latin-ext.woff2","fonts/bricolage-grotesque-normal-latin.woff2","fonts/fonts.css","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png"];
const MEDIA = [{"url":"audio/week-02.m4a","bytes":5715266},{"url":"audio/week-03.m4a","bytes":5871245},{"url":"audio/week-04.m4a","bytes":5480436},{"url":"audio/week-05.m4a","bytes":5846550},{"url":"audio/week-06.m4a","bytes":5610192},{"url":"pdf/CB-Week-2.pdf","bytes":1388274},{"url":"pdf/CB-Week-3.pdf","bytes":1508085},{"url":"pdf/CB-Week-4.pdf","bytes":1412690},{"url":"pdf/CB-Week-5.pdf","bytes":1587393},{"url":"pdf/CB-Week-6.pdf","bytes":1205844}];
const CORE_CACHE = 'afe-ucak-core-' + VERSION;
const MEDIA_CACHE = 'afe-ucak-media-v1';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CORE_CACHE);
    await Promise.all(CORE.map(async u => {
      const r = await fetch(new Request(u, { cache: 'reload' }));
      if (!r.ok) throw new Error(u + ' ' + r.status);
      await c.put(u, r);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('afe-ucak-core-') && k !== CORE_CACHE) await caches.delete(k);
    // media files that are no longer part of the pack
    const m = await caches.open(MEDIA_CACHE);
    const keep = new Set(MEDIA.map(x => new URL(x.url + '?b=' + x.bytes, self.registration.scope).href));
    for (const r of await m.keys()) if (!keep.has(r.url)) await m.delete(r);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'version') e.source.postMessage({ version: VERSION }); });

function ranged(req, res) {
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m) return res;
  return res.arrayBuffer().then(buf => {
    const size = buf.byteLength;
    let start = m[1] === '' ? size - Number(m[2]) : Number(m[1]);
    let end = m[1] !== '' && m[2] !== '' ? Number(m[2]) : size - 1;
    start = Math.max(0, start); end = Math.min(size - 1, end);
    if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    return new Response(buf.slice(start, end + 1), {
      status: 206, statusText: 'Partial Content',
      headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' },
    });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const rel = url.href.slice(self.registration.scope.length).split('?')[0];
  if (rel === 'version.json' || rel === 'sw.js') return; // always network: used to detect updates
  e.respondWith((async () => {
    const info = MEDIA.find(x => x.url === rel);
    if (info) {
      const m = await caches.open(MEDIA_CACHE);
      const hit = await m.match(info.url + '?b=' + info.bytes);
      if (hit) return ranged(req, hit);
      return fetch(req);
    }
    const c = await caches.open(CORE_CACHE);
    const hit = await c.match(req.mode === 'navigate' || rel === '' || rel === 'index.html' ? './' : rel, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); }
    catch { return req.mode === 'navigate' ? (await c.match('./')) || Response.error() : Response.error(); }
  })());
});
