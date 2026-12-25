/* Graphiques : notifications des alertes (Android les demande par ce fichier). Ne met rien en cache, ne lit aucune page. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {   // ramène la page devant, sur l'actif de l'alerte
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const c = l.find(x => x.url.startsWith(self.registration.scope));
    if (!c) return self.clients.openWindow(self.registration.scope);
    c.postMessage({ alerte: e.notification.data }); return c.focus();
  }));
});
