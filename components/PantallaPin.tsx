"use client";

import { useActionState } from "react";
import { entrar } from "@/app/acciones";

/** Con `alEntrar` (la demo) vale cualquier número y no se habla con el servidor: no da sesión para la web real. */
export function PantallaPin({ alEntrar }: { alEntrar?: () => void } = {}) {
  const [estado, accion, enviando] = useActionState(entrar, undefined);
  return (
    <main className="pantalla-pin">
      <div className="tarjeta-pin">
        <div className="lazo" aria-hidden>🎀</div>
        <h1>Solo para ti</h1>
        <p>Escribe el código secreto para entrar</p>
        <form
          action={alEntrar ? undefined : accion}
          onSubmit={
            alEntrar
              ? (e) => {
                  e.preventDefault();
                  alEntrar();
                }
              : undefined
          }
        >
          <input
            name="pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            required
            pattern={alEntrar ? "[0-9]+" : undefined}
            aria-label="Código"
            className="campo-pin"
          />
          <button type="submit" disabled={enviando} className="boton">
            {enviando ? "Comprobando…" : "Entrar"}
          </button>
        </form>
        {estado?.error && <p className="error-pin">{estado.error}</p>}
      </div>
    </main>
  );
}
