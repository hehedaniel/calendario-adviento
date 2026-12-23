"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { responderPuerta } from "@/app/registro-acciones";
import type { MensajeHilo } from "@/lib/registro";
import { leerLeidas, marcarLeidas } from "./vistas-contestaciones";

const REACCIONES = ["❤️", "😂", "🥹", "😍", "😭", "🔥"];
const clave = (dia: number) => `respondida-${dia}`;

/** Al final de cada puerta: una reacción y, si quiere, una notita que te llega a ti. */
export function RespuestaPuerta({ dia, hilo = [], soloLectura = false }: { dia: number; hilo?: MensajeHilo[]; soloLectura?: boolean }) {
  return (
    <>
      {hilo.length > 0 && <Contestaciones hilo={hilo} />}
      {/* En la copia para siempre ya no se guardan notitas nuevas: se ve lo que hubo, sin formulario */}
      {!soloLectura && <FormularioRespuesta dia={dia} />}
    </>
  );
}

/** Lo que le has contestado a sus notitas de esta puerta. Al verlo, deja de salir el 💌 en el calendario. */
function Contestaciones({ hilo }: { hilo: MensajeHilo[] }) {
  const [nuevas, setNuevas] = useState<string[]>([]);
  const [visible, setVisible] = useState(false);
  const caja = useRef<HTMLElement>(null);

  useEffect(() => {
    const leidas = leerLeidas();
    setNuevas(hilo.filter((m) => !leidas.includes(m.clave)).map((m) => m.clave));
  }, [hilo]);

  // Mientras la animación de abrir la puerta la tapa, no cuenta como leída.
  useEffect(() => {
    let espera: ReturnType<typeof setTimeout> | undefined;
    const mirar = setInterval(() => {
      if (!caja.current || caja.current.closest(".revelado-oculto")) return;
      clearInterval(mirar);
      setVisible(true);
      marcarLeidas(hilo.map((m) => m.clave));
      if (location.hash === "#contestacion")
        espera = setTimeout(() => caja.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 900);
    }, 400);
    return () => {
      clearInterval(mirar);
      clearTimeout(espera);
    };
  }, [hilo]);

  return (
    <section className={`contestaciones ${visible ? "visible" : ""}`} id="contestacion" ref={caja}>
      <p className="respuesta-titulo">💌 {hilo.length === 1 ? "Te he contestado" : "Te he contestado a tus notitas"}</p>
      {hilo.map((m) => (
        <div key={m.clave} className={`contestacion ${nuevas.includes(m.clave) ? "nueva" : ""}`}>
          {(m.nota || m.reaccion) && (
            <p className="contestacion-suya">
              <span className="contestacion-quien">Tú</span>
              {m.reaccion} {m.nota && `«${m.nota}»`}
            </p>
          )}
          <p className="contestacion-mia">
            {m.texto}
            {nuevas.includes(m.clave) && <span className="contestacion-nueva">nueva</span>}
          </p>
        </div>
      ))}
    </section>
  );
}

function FormularioRespuesta({ dia }: { dia: number }) {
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
