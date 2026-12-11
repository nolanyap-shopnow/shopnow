self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => self.clients.claim());
// Background Web Push requires a VAPID-enabled push server and subscription endpoint.
