"use client";

import { useEffect } from "react";
import { apuntarVisita } from "@/app/registro-acciones";

// La entrada al calendario se cuenta al cargarlo y cada vez que vuelve a la app desde otra (o desbloquea el móvil),
// pero no al volver al calendario desde una puerta: eso ya se apunta como visita a esa puerta.
let entradaContada = false;

/** Apunta que ha vuelto a una puerta ya abierta (o que ha entrado, con dia 0). Sin límite. */
export function avisarVisita(dia: number) {
  apuntarVisita(dia).catch(() => {});
}

export function ApuntarVisita() {
  useEffect(() => {
    if (!entradaContada) {
      entradaContada = true;
      avisarVisita(0);
    }
    const alVolver = () => {
      if (document.visibilityState === "visible") avisarVisita(0);
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, []);
  return null;
}
