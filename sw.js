// Serves unlocked (decrypted) protected experiences from Cache Storage at /vault/<slug>/…
// Everything else goes straight to the network. See /assets/vault.js.
const CACHE = 'ba-vault';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith('/vault/')) return;
  e.respondWith(serve(e.request, url));
});

async function serve(request, url) {
  let path = decodeURIComponent(url.pathname);
  if (path.endsWith('/')) path += 'index.html';
  const hit = await (await caches.open(CACHE)).match(path);
  if (!hit) {
    return new Response('This experience is locked. Open it from its page on beastarts.tv and enter the password.',
      { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const range = request.headers.get('Range');
  if (!range) return hit;
  // Media elements (Safari especially) need byte ranges.
  const blob = await hit.blob();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const start = m && m[1] ? +m[1] : 0;
  const end = m && m[2] ? Math.min(+m[2], blob.size - 1) : blob.size - 1;
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': hit.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${blob.size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
