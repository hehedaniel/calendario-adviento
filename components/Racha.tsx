"use client";

import { useEffect, useState } from "react";
import { fechaRacha, leerDiasRacha } from "./vistas";

const DIA = 86_400_000;

/** Resta días a una fecha "AAAA-MM-DD" sin líos de horario de verano. */
function menos(fecha: string, n: number): string {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d) - n * DIA).toISOString().slice(0, 10);
}
const diasEntre = (desde: string, hasta: string) =>
  Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / DIA);

const BRONCAS_UN_DIA = [
  "¿Ayer no viniste? 😤 Se te ha roto la racha. El calendario y yo estamos muy dolidos.",
  "Ayer te esperé toda la noche con la puerta abierta… y nada. Racha a cero 💔",
  "¿Se puede saber dónde estuviste ayer? 🤨 Esa racha no se va a recuperar sola.",
];
const broncaVariosDias = (n: number) =>
  `¿${n} días sin pasarte por aquí? 😾 Esto no se le hace a un calendario. Racha a cero, a empezar de nuevo.`;

type Estado = { tipo: "racha"; dias: number; hoyHecho: boolean } | { tipo: "bronca"; texto: string } | null;

/**
 * "Llevas N días seguidos abriendo puertas 🔥": junta lo que guarda el servidor con lo de este móvil.
 * Si se salta un día, bronca graciosa hasta que abra la de hoy.
 */
export function Racha({ ahora, anio, diasServidor = [] }: { ahora: number; anio: number; diasServidor?: string[] }) {
  const [estado, setEstado] = useState<Estado>(null);

  useEffect(() => {
    const hoy = fechaRacha(ahora);
    const inicio = `${anio}-12-01`;
    const fin = `${anio}-12-24`;
    if (hoy < inicio || hoy > fin) return setEstado(null);
    const dias = new Set([...diasServidor, ...leerDiasRacha()]);
    if (!dias.size) return setEstado(null);

    const ayer = menos(hoy, 1);
    const hoyHecho = dias.has(hoy);
    let desde = hoyHecho ? hoy : dias.has(ayer) ? ayer : null;
    if (!desde) {
      const ultimo = [...dias].filter((d) => d < hoy).sort().pop();
      if (!ultimo) return setEstado(null);
      const saltados = diasEntre(ultimo, hoy) - 1;
      const texto = saltados <= 1 ? BRONCAS_UN_DIA[Number(hoy.slice(-2)) % BRONCAS_UN_DIA.length] : broncaVariosDias(saltados);
      return setEstado({ tipo: "bronca", texto });
    }
    let n = 0;
    while (dias.has(desde) && desde >= inicio) {
      n++;
      desde = menos(desde, 1);
    }
    setEstado({ tipo: "racha", dias: n, hoyHecho });
  }, [ahora, anio, diasServidor]);

  if (!estado) return null;
  if (estado.tipo === "bronca") return <p className="racha racha-bronca">{estado.texto}</p>;
  const { dias, hoyHecho } = estado;
  let texto: string;
  if (dias === 1) texto = hoyHecho ? "Primer día de racha 🔥 ¡Mañana a por el segundo!" : "Ayer empezaste racha 🔥 ¡No la rompas hoy!";
  else texto = `Llevas ${dias} días seguidos abriendo puertas 🔥${hoyHecho ? "" : " ¡Hoy toca seguir!"}`;
  return <p className={`racha ${dias >= 7 ? "racha-larga" : ""}`}>{texto}</p>;
}
