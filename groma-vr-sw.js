/* Groma VR — service worker : l'application s'ouvre même sans réseau.
   Les packs ne sont jamais mis en cache ici (un pack partagé n'y passe qu'un instant ; « Garder ce pack » utilise l'espace privé de l'application). */
const CACHE = 'groma-vr-v98';   // numéro remplacé au build (build.py)
const FILES = ['groma-vr.html', 'groma-vr.webmanifest', 'groma-vr-icon-192.png', 'groma-vr-icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// réseau d'abord (pour recevoir les mises à jour), cache si hors ligne
const SHARE = 'groma-vr-partage';
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.origin === location.origin && url.searchParams.has('partage')) {
    e.respondWith((async () => {
      try {
        const form = await e.request.formData(), f = form.get('fichier');
        if (f && f.size) await (await caches.open(SHARE)).put('partage/fichier', new Response(f, { headers: { 'X-Nom': encodeURIComponent(f.name || 'pack.groma-vr') } }));
      } catch (err) { /* rien de lisible : la page s'ouvre normalement */ }
      return Response.redirect('groma-vr.html?partage=1', 303);
    })());
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('groma-vr.html'))));
});
