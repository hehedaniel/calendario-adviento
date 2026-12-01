// Service worker del calendario: solo sirve para los avisos de la mañana y el globito del icono.
// No guarda páginas en caché: el contenido siempre se pide al servidor.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

// Las puertas que ya se han abierto en este móvil (las apunta la web al abrirlas).
async function puertasVistas() {
  try {
    const cache = await caches.open("calendario-estado");
    const r = await cache.match("/estado/vistas");
    return r ? await r.json() : [];
  } catch {
    return [];
  }
}

self.addEventListener("push", (e) => {
  let m = {};
  try {
    m = e.data ? e.data.json() : {};
  } catch {
    m = { titulo: "Calendario de adviento", cuerpo: e.data ? e.data.text() : "" };
  }
  e.waitUntil(
    (async () => {
      const vistas = await puertasVistas();
      const sinAbrir = (m.disponibles || []).filter((d) => !vistas.includes(d)).length;
      try {
        if (sinAbrir > 0) await self.navigator.setAppBadge(sinAbrir);
        else await self.navigator.clearAppBadge();
      } catch {}
      await self.registration.showNotification(m.titulo || "Calendario de adviento", {
        body: m.cuerpo || "",
        icon: "/icons/icono-192.png",
        badge: "/icons/icono-192.png",
        tag: "puerta-del-dia",
        renotify: true,
        data: { url: m.url || "/" },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(
    (async () => {
      const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const v of ventanas) {
        if ("focus" in v) {
          await v.focus();
          if ("navigate" in v) await v.navigate(url).catch(() => {});
          return;
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
