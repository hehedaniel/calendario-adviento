"use client";

import { useState, useTransition } from "react";
import { contestarAccion } from "@/app/config/acciones";

/** Debajo de cada notita suya en el panel: lo que le contestas. Ella lo ve al volver a entrar a esa puerta. */
export function ContestarNotita({ id, inicial }: { id: string; inicial: string }) {
  const [guardada, setGuardada] = useState(inicial);
  const [texto, setTexto] = useState(inicial);
  const [editando, setEditando] = useState(false);
  const [error, setError] = useState(false);
  const [guardando, empezar] = useTransition();

  const guardar = (t: string) =>
    empezar(async () => {
      setError(false);
      const r = await contestarAccion(id, t).catch(() => ({ ok: false as const }));
      if (!r.ok) return setError(true);
      setGuardada(r.texto ?? "");
      setTexto(r.texto ?? "");
      setEditando(false);
    });

  if (guardada && !editando)
    return (
      <div className="panel-contestacion">
        <span className="panel-contestacion-texto">↳ Le has contestado: {guardada}</span>
        <span className="panel-contestacion-botones">
          <button type="button" onClick={() => setEditando(true)} disabled={guardando}>
            Cambiar
          </button>
          <button type="button" onClick={() => guardar("")} disabled={guardando}>
            {guardando ? "Quitando…" : "Quitar"}
          </button>
        </span>
        {error && <span className="respuesta-error">No se ha podido guardar.</span>}
      </div>
    );

  if (!editando)
    return (
      <div className="panel-contestacion">
        <button type="button" className="panel-contestar" onClick={() => setEditando(true)}>
          ↳ Contestar
        </button>
      </div>
    );

  return (
    <div className="panel-contestacion">
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        maxLength={1000}
        rows={2}
        placeholder="Lo verá en esta puerta la próxima vez que entre"
        disabled={guardando}
        autoFocus
      />
      <span className="panel-contestacion-botones">
        <button type="button" onClick={() => guardar(texto)} disabled={guardando || !texto.trim()}>
          {guardando ? "Guardando…" : "Enviar"}
        </button>
        <button
          type="button"
          onClick={() => {
            setTexto(guardada);
            setEditando(false);
          }}
          disabled={guardando}
        >
          Cancelar
        </button>
      </span>
      {error && <span className="respuesta-error">No se ha podido guardar.</span>}
    </div>
  );
}
