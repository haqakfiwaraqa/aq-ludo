// عالقهوة — service worker بسيط: شبكة الأول، وكاش لما النت يقطع
const CACHE = 'aq-v2';
const FILES = ['/', 'index.html', 'app.css', 'manifest.json', 'icon.svg',
  'engine.js', 'sound.js', 'app-core.js', 'table-scene.js', 'domino.js', 'backgammon.js',
  'cards.js', 'tarnib.js', 'basra.js', 'rami.js', 'shayeb.js', 'tug.js', 'chess.js', 'app-board.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => null).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(() => null);
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html')))
  );
});
