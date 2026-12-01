"use client";

import { useEffect, useState } from "react";
import { suscribirAvisos } from "@/app/avisos-acciones";
import { leerVistas } from "./vistas";

/** La clave pública VAPID viene en base64url; el navegador la quiere en bytes. */
function aBytes(b64: string): Uint8Array<ArrayBuffer> {
  const relleno = "=".repeat((4 - (b64.length % 4)) % 4);
  const bin = atob((b64 + relleno).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const esIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const enPantallaDeInicio = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

type Estado = "nada" | "instalar" | "ofrecer" | "pidiendo" | "activos" | "denegados" | "error";

/**
 * - Registra el service worker y le cuenta qué puertas se han abierto (para el globito del icono).
 * - Pone en el icono el número de puertas disponibles sin abrir.
 * - Ofrece activar el aviso de cada mañana. En iPhone solo funciona con la web añadida a la pantalla de inicio.
 */
export function Avisos({ clavePublica, disponibles }: { clavePublica: string | null; disponibles: number[] }) {
  const [estado, setEstado] = useState<Estado>("nada");

  useEffect(() => {
    const actualizar = async () => {
      const vistas = leerVistas();
      const sinAbrir = disponibles.filter((d) => !vistas.includes(d)).length;
      try {
        const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
        if (sinAbrir > 0) await nav.setAppBadge?.(sinAbrir);
        else await nav.clearAppBadge?.();
      } catch {}
      try {
        const cache = await caches.open("calendario-estado");
        await cache.put("/estado/vistas", new Response(JSON.stringify(vistas), { headers: { "Content-Type": "application/json" } }));
      } catch {}
    };
    actualizar();
    const alVolver = () => !document.hidden && actualizar();
    document.addEventListener("visibilitychange", alVolver);

    (async () => {
      if (!clavePublica || !("serviceWorker" in navigator)) return;
      if (!("PushManager" in window) || !("Notification" in window)) {
        if (esIOS() && !enPantallaDeInicio()) setEstado("instalar");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.register("/sw.js");
        const sub = await reg.pushManager.getSubscription();
        if (sub && Notification.permission === "granted") {
          setEstado("activos");
          suscribirAvisos(sub.toJSON()).catch(() => {}); // por si el servidor la había perdido
        } else setEstado(Notification.permission === "denied" ? "denegados" : "ofrecer");
      } catch {
        setEstado("ofrecer");
      }
    })();
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, [clavePublica, disponibles]);

  async function activar() {
    if (!clavePublica) return;
    setEstado("pidiendo");
    try {
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") return setEstado(permiso === "denied" ? "denegados" : "ofrecer");
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(clavePublica) }));
      const r = await suscribirAvisos(sub.toJSON());
      setEstado(r.ok ? "activos" : "error");
    } catch {
      setEstado("error");
    }
  }

  if (estado === "nada") return null;
  return (
    <div className="avisos">
      {estado === "instalar" && <span>📲 Para que te avise cada mañana: Compartir → «Añadir a pantalla de inicio» y ábrelo desde ahí</span>}
      {(estado === "ofrecer" || estado === "pidiendo") && (
        <button onClick={activar} disabled={estado === "pidiendo"}>
          🔔 Avisarme cada mañana de la puerta nueva
        </button>
      )}
      {estado === "activos" && <span>🔔 Te avisaré cada mañana</span>}
      {estado === "denegados" && <span>🔕 Avisos bloqueados (se activan en Ajustes → Notificaciones)</span>}
      {estado === "error" && <button onClick={activar}>🔔 No se pudo activar. ¿Probamos otra vez?</button>}
    </div>
  );
}
