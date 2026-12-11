"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { probarCodigo } from "@/app/codigo-acciones";

/** La puerta ya toca, pero necesita el código de la notita. Al acertar, la página se recarga con el contenido. */
export function CodigoPuerta({ dia }: { dia: number }) {
  const router = useRouter();
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState(false);
  const [enviando, empezar] = useTransition();

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    setError(false);
    empezar(async () => {
      const r = await probarCodigo(dia, codigo);
      if (r.ok) router.refresh();
      else {
        setError(true);
        setCodigo("");
      }
    });
  };

  return (
    <main className="pantalla-pin">
      <div className="tarjeta-pin">
        <div className="lazo" aria-hidden>🔐</div>
        <h1>Puerta {dia}</h1>
        <p>Esta puerta necesita un código</p>
        <form onSubmit={enviar}>
          <input
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            required
            maxLength={40}
            aria-label="Código de la puerta"
            className="campo-pin"
          />
          <button type="submit" disabled={enviando} className="boton">
            {enviando ? "Comprobando…" : "Abrir"}
          </button>
        </form>
        {error && <p className="error-pin">Ese no es… prueba otra vez</p>}
        <Link href="/" className="boton-volver">
          ← Volver al calendario
        </Link>
      </div>
    </main>
  );
}
