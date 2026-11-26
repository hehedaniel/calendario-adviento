"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useRelojServidor } from "./useRelojServidor";

export function CuentaAtras({
  objetivo,
  ahoraServidor,
  recargar = false,
}: {
  objetivo: number;
  ahoraServidor: number;
  recargar?: boolean;
}) {
  const t = useRelojServidor(ahoraServidor);
  const router = useRouter();
  const recargado = useRef(false);
  const queda = Math.max(0, objetivo - t);

  useEffect(() => {
    // Al llegar a cero se le pregunta al servidor; él decide si ya se abre.
    if (recargar && queda === 0 && !recargado.current) {
      recargado.current = true;
      setTimeout(() => router.refresh(), 1500);
    }
  }, [queda, recargar, router]);

  const s = Math.floor(queda / 1000);
  const partes = [
    { n: Math.floor(s / 86400), l: "días" },
    { n: Math.floor((s % 86400) / 3600), l: "horas" },
    { n: Math.floor((s % 3600) / 60), l: "min" },
    { n: s % 60, l: "seg" },
  ];
  return (
    <div className="cuenta-atras" role="timer">
      {partes.map((p) => (
        <div key={p.l} className="cuenta-celda">
          <span className="cuenta-num">{String(p.n).padStart(2, "0")}</span>
          <span className="cuenta-etq">{p.l}</span>
        </div>
      ))}
    </div>
  );
}
