// Bei jeder Änderung an den App-Dateien die Versionsnummer erhöhen (v1 -> v2 …),
// dann wird der alte Cache beim nächsten Start gelöscht.
const CACHE = "oepnv-v2";
const DATEIEN = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  // Nur eigene Dateien behandeln. Abfragen an die ÖPNV-Schnittstelle (andere Domain) laufen
  // unverändert durch, damit nie veraltete Störungen angezeigt werden.
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;

  // Netzwerk zuerst (immer die neueste Version), bei fehlendem Netz der Cache.
  e.respondWith(
    fetch(req)
      .then((res) => {
        const kopie = res.clone();
        caches.open(CACHE).then((c) => c.put(req, kopie));
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
  );
});
