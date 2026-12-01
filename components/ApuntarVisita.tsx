"use client";

import { useEffect } from "react";
import { apuntarVisita } from "@/app/registro-acciones";

const HUECO = 30 * 60_000; // volver antes de media hora cuenta como la misma visita

/** Apunta que ha entrado (dia 0) o que ha vuelto a una puerta ya abierta, como mucho una vez cada media hora. */
export function avisarVisita(dia: number) {
  try {
    const k = `visita-${dia}`;
    const antes = Number(localStorage.getItem(k) || 0);
    if (Date.now() - antes < HUECO) return;
    localStorage.setItem(k, String(Date.now()));
  } catch {}
  apuntarVisita(dia).catch(() => {});
}

export function ApuntarVisita({ dia }: { dia: number }) {
  useEffect(() => avisarVisita(dia), [dia]);
  return null;
}
