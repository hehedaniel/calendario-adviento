"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const VISTA = "racha-fria-vista";

/**
 * Pantalla de entrada, en el centro, cuando viene de racha pero aún no ha abierto la puerta de hoy.
 * Sale una vez por visita, justo después del sobre (o directamente si el sobre ya se abrió). Se quita sola o tocando.
 */
export function PortadaFria({ dias }: { dias: number }) {
  const [fase, setFase] = useState<"no" | "dentro" | "saliendo">("no");

  useEffect(() => {
    try {
      if (sessionStorage.getItem(VISTA)) return;
    } catch {}
    const mostrar = () => {
      try {
        sessionStorage.setItem(VISTA, "1");
      } catch {}
      setFase("dentro");
    };
    let sobreAbierto = false;
    try {
      sobreAbierto = !!sessionStorage.getItem("sobre-abierto");
    } catch {}
    if (sobreAbierto) {
      mostrar();
      return;
    }
    window.addEventListener("sobre-fuera", mostrar, { once: true });
    return () => window.removeEventListener("sobre-fuera", mostrar);
  }, []);

  useEffect(() => {
    if (fase === "dentro") {
      const t = setTimeout(() => setFase("saliendo"), 3200);
      return () => clearTimeout(t);
    }
    if (fase === "saliendo") {
      const t = setTimeout(() => setFase("no"), 600);
      return () => clearTimeout(t);
    }
  }, [fase]);

  if (fase === "no") return null;
  // Va directamente al body para que ningún contenedor la recorte ni la tape.
  return createPortal(
    <div
      className={`portada-fria ${fase === "saliendo" ? "portada-fria-fuera" : ""}`}
      onClick={() => setFase("saliendo")}
      role="status"
    >
      <span className="portada-fria-copo" aria-hidden>❄</span>
      <p className="portada-fria-titulo">
        Racha de {dias} {dias === 1 ? "día" : "días"} enfriada…
      </p>
      <p className="portada-fria-sub">La racha está fría, ¡actívala!</p>
    </div>,
    document.body,
  );
}
