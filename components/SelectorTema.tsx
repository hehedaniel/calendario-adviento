"use client";

import { useRouter } from "next/navigation";
import { TEMAS, type Tema } from "@/lib/tipos";

const NOMBRES: Record<Tema, string> = {
  clasico: "Clásico",
  nordico: "Nórdico",
  noche: "Noche de regalos",
  kraft: "Papel kraft",
};

/** Solo aparece en desarrollo: cambia de tema al vuelo para comparar. */
export function SelectorTema({ actual }: { actual: Tema }) {
  const router = useRouter();
  const siguiente = TEMAS[(TEMAS.indexOf(actual) + 1) % TEMAS.length];
  return (
    <button
      className="selector-tema"
      onClick={() => {
        document.cookie = `tema-prueba=${siguiente}; path=/; max-age=86400`;
        router.refresh();
      }}
      title="Solo en desarrollo"
    >
      🎨 {NOMBRES[actual]} → {NOMBRES[siguiente]}
    </button>
  );
}

export { NOMBRES as NOMBRES_TEMA };
