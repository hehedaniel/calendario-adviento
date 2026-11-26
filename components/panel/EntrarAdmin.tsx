"use client";

import { useActionState } from "react";
import { entrarAdmin } from "@/app/config/acciones";

export function EntrarAdmin() {
  const [estado, accion, enviando] = useActionState(entrarAdmin, undefined);
  return (
    <main className="panel-main panel-login">
      <h1>Configuración</h1>
      <form action={accion} className="panel-caja">
        <label className="panel-campo">
          <span>Contraseña de admin</span>
          <input name="clave" type="password" autoComplete="current-password" required autoFocus />
        </label>
        <button className="panel-boton" disabled={enviando}>{enviando ? "Entrando…" : "Entrar"}</button>
        {estado?.error && <p className="panel-error">{estado.error}</p>}
      </form>
    </main>
  );
}
