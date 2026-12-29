// Service worker: everything is cached so the pack runs in airplane mode.
// Update rules (v2):
//  - a new version is stored completely and checked file by file before it can take over; a stale or partial copy is refused;
//  - if the open app can show the "Güncelle" button (it leaves a marker), the new version waits for that tap;
//    older clients (v1) and first installs switch at once;
//  - audio and PDF files are never deleted here: the page removes old copies only after the new ones are safely stored,
//    and until then an older copy is served, so a half-finished update can never leave the flight without audio.
const VERSION = '04c3018103';
const CORE = [["./","da97ad0854c0ccea"],["app.css","9d9d1377bef42130"],["app.js","1728ad0fdf01ac20"],["data.json","f273f5d741379b52"],["exam.js","62381438829ee7b7"],["index.html","da97ad0854c0ccea"],["manifest.webmanifest","a33d91ce1989f50e"],["q.js","50b311e7cbb658dc"],["store.js","c9ae0cdbe27d2051"],["util.js","6166150aaa3fed94"],["vis.js","9fddd5d914ae3418"],["fonts/atkinson-hyperlegible-next-italic-latin-ext.woff2","871436be3c2e0104"],["fonts/atkinson-hyperlegible-next-italic-latin.woff2","6e221fe2869a755f"],["fonts/atkinson-hyperlegible-next-normal-latin-ext.woff2","ca1969afa9058a41"],["fonts/atkinson-hyperlegible-next-normal-latin.woff2","1e4cea71d75ec427"],["fonts/bricolage-grotesque-normal-latin-ext.woff2","1d04719f1325400e"],["fonts/bricolage-grotesque-normal-latin.woff2","85f55a58a31e61a2"],["fonts/fonts.css","fa61b45851263ce7"],["icons/apple-touch-icon.png","05b105ffbcb7589b"],["icons/icon-192.png","5a0520bc634dce74"],["icons/icon-512.png","11ca6d974763436a"],["build.json","6faf506cb6457b4f"]];   // [[path, sha256 prefix], ...]
const MEDIA = [{"url":"audio/week-02.m4a","bytes":5650207},{"url":"audio/week-03.m4a","bytes":5588728},{"url":"audio/week-04.m4a","bytes":6025901},{"url":"audio/week-05.m4a","bytes":5846550},{"url":"audio/week-06.m4a","bytes":5610192},{"url":"pdf/CB-Sinav.pdf","bytes":4613489},{"url":"pdf/CB-Week-10.pdf","bytes":2979747},{"url":"pdf/CB-Week-11.pdf","bytes":2291837},{"url":"pdf/CB-Week-2.pdf","bytes":2551617},{"url":"pdf/CB-Week-3.pdf","bytes":2741140},{"url":"pdf/CB-Week-4.pdf","bytes":2708914},{"url":"pdf/CB-Week-5.pdf","bytes":2818058},{"url":"pdf/CB-Week-6.pdf","bytes":2534012},{"url":"pdf/CB-Week-7.pdf","bytes":2825705},{"url":"pdf/CB-Week-8.pdf","bytes":2844005},{"url":"pdf/CB-Week-9.pdf","bytes":3078534}]; // [{ url, bytes }, ...]
const CORE_CACHE = 'afe-ucak-core-' + VERSION;
const MEDIA_CACHE = 'afe-ucak-media-v1';
const META_CACHE = 'afe-ucak-meta';

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CORE_CACHE);
    await Promise.all(CORE.map(async ([u, sum]) => {
      // "?v=" makes the CDN fetch a fresh copy; the file is stored under its plain path.
      const r = await fetch(new Request((u === './' ? 'index.html' : u) + '?v=' + VERSION, { cache: 'reload' }));
      if (!r.ok) throw new Error(u + ' ' + r.status);
      const buf = await r.arrayBuffer();
      if (hex(await crypto.subtle.digest('SHA-256', buf)).slice(0, 16) !== sum) throw new Error(u + ' does not match this version');
      await c.put(u, new Response(buf, { status: 200, headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream', 'Content-Length': String(buf.byteLength) } }));
    }));
    const meta = await caches.open(META_CACHE);
    if (!(await meta.match('ui'))) await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('afe-ucak-core-') && k !== CORE_CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'version') e.source.postMessage({ version: VERSION });
  if (e.data === 'skip') self.skipWaiting();
});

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

// The newest stored copy of a media file, whatever its size tag.
async function anyCopy(cache, url) {
  const want = new URL(url, self.registration.scope).href;
  const keys = (await cache.keys()).filter(k => k.url.split('?')[0] === want);
  return keys.length ? cache.match(keys[keys.length - 1]) : null;
}
const withTimeout = (req, ms) => { const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms); return fetch(req, { signal: ac.signal }).finally(() => clearTimeout(t)); };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const rel = url.href.slice(self.registration.scope.length).split('?')[0].split('#')[0];
  if (rel === 'version.json' || rel === 'sw.js') return; // always network: used to detect updates
  e.respondWith((async () => {
    const info = MEDIA.find(x => x.url === rel);
    if (info) {
      const m = await caches.open(MEDIA_CACHE);
      const hit = await m.match(info.url + '?b=' + info.bytes);
      if (hit) return ranged(req, hit);
      if (url.search) return fetch(req); // the page is downloading the new copy
      // Not stored yet: try the network briefly, otherwise play the older copy.
      try { const r = await withTimeout(req, 4000); if (r.ok || r.status === 206) return r; } catch { /* offline */ }
      const old = await anyCopy(m, info.url);
      return old ? ranged(req, old) : Response.error();
    }
    const c = await caches.open(CORE_CACHE);
    const hit = await c.match(req.mode === 'navigate' || rel === '' || rel === 'index.html' ? './' : rel, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); }
    catch { return req.mode === 'navigate' ? (await c.match('./')) || Response.error() : Response.error(); }
  })());
});
