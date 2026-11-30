"use client";

import { useState, useTransition } from "react";
import { guardarAjustesAccion } from "@/app/config/acciones";
import { TEMAS, type Ajustes } from "@/lib/tipos";
import { NOMBRES_TEMA } from "../SelectorTema";

export function PanelAjustes({ inicial }: { inicial: Ajustes }) {
  const [a, setA] = useState(inicial);
  const [guardando, empezar] = useTransition();
  const [msg, setMsg] = useState("");

  const guardar = (nuevo: Ajustes) => {
    setA(nuevo);
    // El panel se pinta al momento con el diseño elegido, para ver cómo queda.
    document.documentElement.dataset.tema = nuevo.tema;
    empezar(async () => {
      await guardarAjustesAccion(nuevo);
      setMsg("Guardado ✓");
      setTimeout(() => setMsg(""), 1800);
    });
  };

  return (
    <section className="panel-caja">
      <h2>Ajustes generales {guardando ? "…" : msg && <span className="panel-ok">{msg}</span>}</h2>

      <p className="panel-etq">Diseño</p>
      <div className="panel-temas">
        {TEMAS.map((t) => (
          <button key={t} className={`panel-tema tema-${t} ${a.tema === t ? "activo" : ""}`} onClick={() => guardar({ ...a, tema: t })}>
            <span className="panel-tema-muestra" />
            {NOMBRES_TEMA[t]}
          </button>
        ))}
      </div>

      <label className="panel-check">
        <input type="checkbox" checked={a.obligarOrden} onChange={(e) => guardar({ ...a, obligarOrden: e.target.checked })} />
        Obligar a abrir las puertas en orden (si se salta una, se le pide abrir la anterior)
      </label>
      <label className="panel-check">
        <input type="checkbox" checked={a.efectos.nieve} onChange={(e) => guardar({ ...a, efectos: { ...a.efectos, nieve: e.target.checked } })} />
        Nieve cayendo
      </label>
      <label className="panel-check">
        <input type="checkbox" checked={a.efectos.luces} onChange={(e) => guardar({ ...a, efectos: { ...a.efectos, luces: e.target.checked } })} />
        Guirnalda de luces sobre el calendario
      </label>
      <label className="panel-check">
        <input type="checkbox" checked={a.efectos.destellos} onChange={(e) => guardar({ ...a, efectos: { ...a.efectos, destellos: e.target.checked } })} />
        Lluvia de estrellas al abrir cada puerta
      </label>
      <p className="panel-nota">El nombre de la portada y el PIN se cambian en <code>.env.local</code> (y en Vercel).</p>
    </section>
  );
}
