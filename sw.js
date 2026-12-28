/* Çiftçi Sorgulama Botu - service worker: sessiz arka plan güncelleme */
const VER = 'csb-v5';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VER).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VER).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(req) {
  const c = await caches.open(VER);
  try {
    const r = await fetch(req, { cache: 'no-store' });
    if (r && r.ok) c.put(req, r.clone());
    return r;
  } catch (err) {
    const m = await c.match(req, { ignoreSearch: true });
    if (m) return m;
    throw err;
  }
}

async function cacheFirst(req) {
  const c = await caches.open(VER);
  const m = await c.match(req);
  if (m) {
    // arka planda sessizce tazele
    fetch(req).then((r) => { if (r && r.ok) c.put(req, r.clone()); }).catch(() => {});
    return m;
  }
  const r = await fetch(req);
  if (r && r.ok) c.put(req, r.clone());
  return r;
}

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const p = u.pathname;
  if (p.endsWith('data.enc.json') || p.endsWith('veri.json') || p.endsWith('avans.json') || p.endsWith('randevu.json') || p.endsWith('duyuru.json') || p.endsWith('index.html') || p.endsWith('sw.js') || p.endsWith('/')) {
    e.respondWith(networkFirst(e.request));
  } else {
    e.respondWith(cacheFirst(e.request));
  }
});
