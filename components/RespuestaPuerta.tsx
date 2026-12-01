"use client";

import { useEffect, useState, useTransition } from "react";
import { responderPuerta } from "@/app/registro-acciones";

const REACCIONES = ["❤️", "😂", "🥹", "😍", "😭", "🔥"];
const clave = (dia: number) => `respondida-${dia}`;

/** Al final de cada puerta: una reacción y, si quiere, una notita que te llega a ti. */
export function RespuestaPuerta({ dia }: { dia: number }) {
  const [reaccion, setReaccion] = useState<string | null>(null);
  const [nota, setNota] = useState("");
  const [enviada, setEnviada] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [enviando, empezar] = useTransition();

  useEffect(() => {
    try {
      setEnviada(localStorage.getItem(clave(dia)));
    } catch {}
  }, [dia]);

  const enviar = (r: string | null, n: string) =>
    empezar(async () => {
      setError(false);
      const res = await responderPuerta(dia, r, n).catch(() => ({ ok: false }));
      if (!res.ok) return setError(true);
      const resumen = [r, n.trim() && "💌"].filter(Boolean).join(" ") || "💌";
      try {
        localStorage.setItem(clave(dia), resumen);
      } catch {}
      setEnviada(resumen);
      setReaccion(null);
      setNota("");
    });

  if (enviada)
    return (
      <div className="respuesta respuesta-hecha">
        <p>Le ha llegado tu respuesta {enviada}</p>
        <button className="respuesta-otra" onClick={() => setEnviada(null)}>
          Mandar otra
        </button>
      </div>
    );

  return (
    <div className="respuesta">
      <p className="respuesta-titulo">¿Qué te ha parecido?</p>
      <div className="respuesta-emojis">
        {REACCIONES.map((r) => (
          <button
            key={r}
            className={reaccion === r ? "activa" : ""}
            onClick={() => setReaccion(reaccion === r ? null : r)}
            aria-pressed={reaccion === r}
            disabled={enviando}
          >
            {r}
          </button>
        ))}
      </div>
      <textarea
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        maxLength={500}
        rows={2}
        placeholder="Si quieres, déjame una notita…"
        disabled={enviando}
      />
      <button className="boton" disabled={enviando || (!reaccion && !nota.trim())} onClick={() => enviar(reaccion, nota)}>
        {enviando ? "Enviando…" : "Enviar 💌"}
      </button>
      {error && <p className="respuesta-error">No se ha podido enviar. ¿Probamos otra vez?</p>}
    </div>
  );
}
