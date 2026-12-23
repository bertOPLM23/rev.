/* Service worker de rev. (BUILD de référence : voir la constante BUILD dans index.html).
   - Garde la page et les fichiers fixes du site sur l'appareil (cache « rev-shell-v1 ») : l'app s'ouvre sans attendre le réseau.
   - La page est servie depuis l'appareil ; sa mise à jour est faite par index.html (vérification de BUILD), qui range
     la nouvelle version dans ce même cache puis recharge. Les fichiers fixes (icônes…) sont rafraîchis en arrière-plan.
   - Jamais traités ici : les autres sites (Supabase…), les adresses avec « ? », sw.js lui-même, tout ce qui n'est pas GET.
   - Aucune redirection ni réponse en erreur n'est mise en cache.
   En cas de problème : publier à la place le fichier sw-secours.js renommé en sw.js (il se désinscrit et vide le cache). */
const CACHE = 'rev-shell-v1';
const SHELL = new URL('./', self.registration.scope).href;
const STATIC = ['apple-touch-icon.png', 'favicon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'manifest.webmanifest'];

const okToKeep = (r) => r && r.ok && r.status === 200 && !r.redirected && r.type === 'basic';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // la page : seulement si elle n'est pas déjà là (une version rangée par index.html reste prioritaire)
    if (!(await c.match(SHELL))) {
      try { const r = await fetch(SHELL, { cache: 'no-cache' }); if (okToKeep(r)) await c.put(SHELL, r); } catch (e) {}
    }
    await Promise.all(STATIC.map(async (f) => {
      try { const r = await fetch(f, { cache: 'no-cache' }); if (okToKeep(r)) await c.put(new URL(f, self.registration.scope).href, r); } catch (e) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => k.startsWith('rev-shell-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // Supabase et tout autre site : jamais touchés
  if (url.search) return;                                    // adresses avec « ? » (dont la vérification de version)
  if (url.pathname === new URL(self.location.href).pathname) return; // sw.js lui-même
  const scopePath = new URL(self.registration.scope).pathname;

  // la page (« / » ou « /index.html ») : depuis l'appareil, sinon réseau
  if (req.mode === 'navigate' || url.pathname === scopePath || url.pathname === scopePath + 'index.html') {
    event.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(SHELL);
      if (hit) return hit;
      const r = await fetch(req);
      if (okToKeep(r)) { try { await c.put(SHELL, r.clone()); } catch (e) {} }
      return r;
    })());
    return;
  }

  // fichiers fixes du site : depuis l'appareil tout de suite, rafraîchis en arrière-plan
  event.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    const net = fetch(req).then(async (r) => { if (okToKeep(r)) { try { await c.put(req, r.clone()); } catch (e) {} } return r; });
    if (hit) { event.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
