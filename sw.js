// Hält die Seite für den Offline-Betrieb vor. Lädt nur die Programmdateien, nie Daten.
const CACHE = "notenauswertung-a2323e04ef";
const DATEIEN = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./pdf.min.js", "./pdf.worker.min.js"];
// Beim Einrichten alles frisch vom Server holen, am Zwischenspeicher des Browsers vorbei. Die Startseite muss zu der Fassung passen,
// deren Prüfsumme im Namen des Speichers steht. Sonst gilt das Einrichten als gescheitert, die alte Fassung bleibt und der Browser versucht es beim nächsten Öffnen wieder
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const antworten = await Promise.all(DATEIEN.map((u) => fetch(new Request(u, { cache: "no-cache" }))));
    if (antworten.some((r) => !r.ok)) throw new Error("Eine Datei fehlt");
    const start = await antworten[DATEIEN.indexOf("./index.html")].clone().arrayBuffer();
    const summe = [...new Uint8Array(await crypto.subtle.digest("SHA-1", start))].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (summe.slice(0, 10) !== CACHE.slice(-10)) throw new Error("Die Startseite passt nicht zur Fassung");
    const c = await caches.open(CACHE);
    await Promise.all(DATEIEN.map((u, i) => c.put(u, antworten[i])));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => {
  // Nur eigene alte Speicher löschen. Andere Werkzeuge unter derselben Adresse (etwa gleichungen/) behalten ihre
  e.waitUntil(caches.keys().then((namen) => Promise.all(namen.filter((n) => n.startsWith("notenauswertung-") && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
// Die Seite fragt nach der Fassung, um neben der Fassung „Neue Fassung da“ zeigen zu können
self.addEventListener("message", (e) => { if (e.data === "fassung" && e.source) e.source.postMessage({ fassung: CACHE }); });
// Sofort aus dem Speicher, damit das Tool auch bei schlechtem Netz gleich startet. Eine neue Fassung holt der Browser im Hintergrund:
// Er prüft diese Datei bei jedem Öffnen, richtet die neue Fassung ein und sie gilt ab dem nächsten Laden. Ans Netz geht nur, was nicht im Speicher liegt
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;
  // Unterordner gehören anderen Werkzeugen mit eigenem Service Worker
  if (new URL(e.request.url).pathname.slice(new URL("./", self.location).pathname.length).includes("/")) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }).then((r) => r ||
    fetch(e.request).then((n) => { if (n.ok) c.put(e.request, n.clone()); return n; }).catch(() => c.match("./index.html")))));
});
