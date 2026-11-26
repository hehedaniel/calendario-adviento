"use client";

import { useEffect, useState } from "react";

/**
 * Reloj basado en la hora del servidor: corrige el desfase del móvil,
 * así que cambiar la fecha del teléfono no adelanta nada.
 */
export function useRelojServidor(ahoraServidor: number, cadaMs = 1000) {
  const [desfase] = useState(() => ahoraServidor - Date.now());
  const [t, setT] = useState(ahoraServidor);
  useEffect(() => {
    const tick = () => setT(Date.now() + desfase);
    tick();
    const id = setInterval(tick, cadaMs);
    return () => clearInterval(id);
  }, [desfase, cadaMs]);
  return t;
}

export function textoQueda(ms: number): string {
  if (ms <= 0) return "ya";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d} ${d === 1 ? "día" : "días"} y ${h} ${h === 1 ? "hora" : "horas"}`;
  if (h > 0) return `${h} h y ${m} min`;
  const seg = s % 60;
  return m > 0 ? `${m} min y ${seg} s` : `${seg} s`;
}
