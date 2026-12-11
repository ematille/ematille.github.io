// Retires the old Scheme web app worker that was installed at ematille.com/app/.
// Clears its caches, unregisters itself, and sends open windows to the new address.
// Notes live in IndexedDB on the same origin and are not touched.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('scheme-app-')).map((k) => caches.delete(k)));
    await self.registration.unregister();
    const windows = await self.clients.matchAll({ type: 'window' });
    await Promise.all(windows.map((c) => c.navigate('/scheme/app/?moved=1').catch(() => {})));
  })());
});
