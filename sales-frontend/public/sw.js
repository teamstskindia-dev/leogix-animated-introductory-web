/*
 * Leogix Sales service worker. It is here only so the app is installable in every browser that still asks
 * for one. On purpose it has no fetch handler and caches nothing: every request goes straight to the network,
 * exactly as without it (no offline mode). Served with Service-Worker-Allowed so its scope can be
 * /products/sales (see next.config.ts).
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
