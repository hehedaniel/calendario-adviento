"use client";

import { useEffect, useRef, useState } from "react";

const idDe = (url?: string) => url?.match(/store\.steampowered\.com\/app\/(\d+)/)?.[1];

/** Miniaturas de la tienda de Steam (la cabecera de 460×215). Si una no existe, se prueba la siguiente. */
const miniaturas = (id: string) => [
  `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/header.jpg`,
  `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/header.jpg`,
  `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/header.jpg`,
];

/**
 * Vale por un juego que ya está regalado en su cuenta.
 * Cuando lleva 2 segundos a la vista, se sella como canjeado (cada vez que entra, para que vuelva a verlo).
 */
export function ValeSteam({ juego, url, imagen }: { juego: string; url?: string; imagen?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const [canjeado, setCanjeado] = useState(false);
  const id = idDe(url);
  const fuentes = imagen ? [imagen] : id ? miniaturas(id) : [];
  const [intento, setIntento] = useState(0);
  const src = fuentes[intento];

  useEffect(() => {
    const el = caja.current;
    if (!el || canjeado) return;
    // Cuenta el tiempo que el vale está de verdad a la vista: no mientras sigue la animación de apertura
    // (el contenido está montado pero oculto), ni con la pestaña en segundo plano.
    let visto = 0;
    const PASO = 250;
    const reloj = setInterval(() => {
      const r = el.getBoundingClientRect();
      const alto = window.innerHeight || document.documentElement.clientHeight;
      const dentro = Math.max(0, Math.min(r.bottom, alto) - Math.max(r.top, 0));
      const aLaVista = !document.hidden && !el.closest('[aria-hidden="true"]') && r.height > 0 && dentro / Math.min(r.height, alto) >= 0.6;
      visto = aLaVista ? visto + PASO : 0;
      if (visto >= 2000) {
        clearInterval(reloj);
        setCanjeado(true);
      }
    }, PASO);
    return () => clearInterval(reloj);
  }, [canjeado]);

  useEffect(() => {
    if (!canjeado) return;
    try {
      navigator.vibrate?.([30, 60, 30]);
    } catch {}
  }, [canjeado]);

  return (
    <div ref={caja} className={`bloque bloque-vale bloque-steam ${canjeado ? "canjeado" : ""}`}>
      <span className="vale-etq">Vale por</span>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="steam-miniatura" src={src} alt="" referrerPolicy="no-referrer" onError={() => setIntento((i) => i + 1)} />
      )}
      <span className="vale-texto">{juego}</span>
      <span className="steam-estado" aria-live="polite">
        {canjeado ? (
          <>
            <strong>✅ Este vale ha sido canjeado con éxito</strong>
            <span>¡Revisa tu cuenta de Steam! 🎮</span>
          </>
        ) : (
          <span className="vale-sello">Válido para siempre</span>
        )}
      </span>
      <span className="steam-sello" aria-hidden>
        Canjeado
      </span>
    </div>
  );
}
