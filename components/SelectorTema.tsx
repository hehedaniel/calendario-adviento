"use client";

import { useEffect, useState } from "react";
import { claveTema } from "@/lib/tema";
import { TEMAS, type Tema } from "@/lib/tipos";

const NOMBRES: Record<Tema, string> = {
  clasico: "Clásico",
  nordico: "Nórdico",
  noche: "Noche de regalos",
  kraft: "Papel kraft",
};

/** Selector discreto al final del calendario: cambia el diseño y lo recuerda en este móvil. */
export function SelectorTema({ base = "" }: { base?: string }) {
  const [actual, setActual] = useState<Tema | null>(null);

  useEffect(() => {
    setActual(document.documentElement.dataset.tema as Tema);
  }, []);

  function elegir(t: Tema) {
    document.documentElement.dataset.tema = t;
    setActual(t);
    try {
      localStorage.setItem(claveTema(base), t);
    } catch {}
  }

  return (
    <nav className="selector-tema" aria-label="Diseño">
      <span className="selector-tema-etq">Diseño</span>
      {TEMAS.map((t) => (
        <button
          key={t}
          className={`selector-tema-opcion tema-${t} ${actual === t ? "activo" : ""}`}
          onClick={() => elegir(t)}
          aria-label={NOMBRES[t]}
          aria-pressed={actual === t}
          title={NOMBRES[t]}
        >
          <span className="panel-tema-muestra" />
        </button>
      ))}
    </nav>
  );
}

export { NOMBRES as NOMBRES_TEMA };
