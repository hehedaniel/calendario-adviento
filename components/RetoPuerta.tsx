"use client";

import { useMemo, useState, useTransition } from "react";
import { rendirseReto, responderReto, solucionReto, superarMinijuego, type DondeReto } from "@/app/reto-acciones";
import type { RetoPublico } from "@/lib/tipos";
import { Puzle, SopaLetras } from "./Minijuegos";

/**
 * Puerta sorpresa. La respuesta la comprueba el servidor; cuando se acierta (o se rinde),
 * el servidor deja una cookie y la página se recarga ya con el contenido.
 * En la vista previa (`donde="prueba"`) no hay cookie: al superarlo se llama a `onSuperado`.
 */
export function RetoPuerta({
  dia,
  reto,
  donde,
  rotulo,
  onSuperado,
}: {
  dia: number;
  reto: RetoPublico;
  donde: DondeReto;
  rotulo?: string;
  onSuperado?: () => void;
}) {
  const nombre = rotulo ?? dia;
  const [solucion, setSolucion] = useState<string | null>(null);
  const [rendida, setRendida] = useState(false);
  const [abriendo, setAbriendo] = useState(false);

  // Al guardar la cookie de "superado", la página se recarga sola con el contenido.
  const abrir = () => {
    setAbriendo(true);
    rendirseReto(dia, donde).then((r) => (r.ok ? onSuperado?.() : setAbriendo(false)));
  };

  if (rendida) {
    return (
      <div className="reto reto-rendida">
        <p className="reto-etq">Puerta {nombre}</p>
        {solucion ? (
          <>
            <p>La respuesta era</p>
            <p className="reto-solucion">{solucion}</p>
          </>
        ) : (
          <p>¡No pasa nada! 😘</p>
        )}
        <button className="boton" onClick={abrir} disabled={abriendo}>
          {abriendo ? "Abriendo…" : "Abrir la puerta"}
        </button>
      </div>
    );
  }

  const rendirse = async () => {
    const r = await solucionReto(dia, donde);
    if (r.ok) {
      setSolucion(r.solucion ?? null);
      setRendida(true);
    }
  };

  if (reto.tipo === "memoria") return <Memoria dia={dia} donde={donde} nombre={nombre} onSuperado={onSuperado} />;
  if (reto.tipo === "puzle")
    return <Puzle dia={dia} donde={donde} nombre={nombre} foto={reto.foto} piezas={reto.piezas} onSuperado={onSuperado} onRendirse={rendirse} />;
  if (reto.tipo === "sopa")
    return <SopaLetras dia={dia} donde={donde} nombre={nombre} palabras={reto.palabras} onSuperado={onSuperado} onRendirse={rendirse} />;
  return <Pregunta dia={dia} reto={reto} donde={donde} onRendirse={rendirse} nombre={nombre} onSuperado={onSuperado} />;
}

function Pregunta({
  dia,
  nombre,
  reto,
  donde,
  onRendirse,
  onSuperado,
}: {
  dia: number;
  nombre: number | string;
  reto: Extract<RetoPublico, { tipo: "pregunta" | "opciones" }>;
  donde: DondeReto;
  onRendirse: () => void;
  onSuperado?: () => void;
}) {
  const [texto, setTexto] = useState("");
  const [fallos, setFallos] = useState(0);
  const [mal, setMal] = useState<number[]>([]);
  const [sacudir, setSacudir] = useState(false);
  const [acierto, setAcierto] = useState(false);
  const [enviando, empezar] = useTransition();

  const responder = (respuesta: string, opcion?: number) =>
    empezar(async () => {
      const r = await responderReto(dia, respuesta, donde);
      if (r.ok) {
        setAcierto(true);
        try {
          navigator.vibrate?.(60);
        } catch {}
        // Un momento para celebrarlo y luego se abre de verdad.
        setTimeout(() => responderReto(dia, respuesta, donde, true).then((r) => r.ok && onSuperado?.()), 900);
        return;
      }
      setFallos((f) => f + 1);
      if (opcion !== undefined) setMal((m) => [...m, opcion]);
      setSacudir(true);
      setTimeout(() => setSacudir(false), 450);
      try {
        navigator.vibrate?.([30, 40, 30]);
      } catch {}
    });

  return (
    <div className={`reto ${sacudir ? "sacudir" : ""} ${acierto ? "reto-acierto" : ""}`}>
      <p className="reto-etq">🎁 Puerta sorpresa · {nombre}</p>
      <h2 className="reto-pregunta">{reto.pregunta}</h2>

      {reto.tipo === "pregunta" ? (
        <form
          className="reto-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (texto.trim()) responder(texto);
          }}
        >
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Tu respuesta"
            autoComplete="off"
            autoCapitalize="off"
            className="reto-campo"
            disabled={acierto}
          />
          <button className="boton" disabled={enviando || acierto || !texto.trim()}>
            {enviando ? "…" : "Comprobar"}
          </button>
        </form>
      ) : (
        <div className="reto-opciones">
          {reto.opciones.map((o, i) => (
            <button
              key={i}
              className={`reto-opcion ${mal.includes(i) ? "mal" : ""}`}
              disabled={enviando || acierto || mal.includes(i)}
              onClick={() => responder(String(i), i)}
            >
              {o}
            </button>
          ))}
        </div>
      )}

      <p className="reto-estado" aria-live="polite">
        {acierto ? "¡Correcto! 🎉" : fallos > 0 ? "Casi… prueba otra vez" : " "}
      </p>
      {!acierto && fallos > 0 && reto.pista && <p className="reto-pista">💡 Pista: {reto.pista}</p>}
      {!acierto && fallos >= reto.intentos && (
        <button className="reto-rendirse" onClick={onRendirse}>
          Me rindo
        </button>
      )}
    </div>
  );
}

const FIGURAS = ["🎄", "⭐", "🎁", "❄️", "🦌", "🔔"];

function Memoria({ dia, donde, nombre, onSuperado }: { dia: number; donde: DondeReto; nombre: number | string; onSuperado?: () => void }) {
  const cartas = useMemo(() => {
    const c = [...FIGURAS, ...FIGURAS].map((f, i) => ({ f, id: i }));
    for (let i = c.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [c[i], c[j]] = [c[j], c[i]];
    }
    return c;
  }, []);
  const [vueltas, setVueltas] = useState<number[]>([]);
  const [hechas, setHechas] = useState<string[]>([]);
  const [bloqueo, setBloqueo] = useState(false);
  const [fin, setFin] = useState(false);

  const tocar = (i: number) => {
    if (bloqueo || fin || vueltas.includes(i) || hechas.includes(cartas[i].f)) return;
    const v = [...vueltas, i];
    setVueltas(v);
    if (v.length < 2) return;
    const [a, b] = v;
    if (cartas[a].f === cartas[b].f) {
      const h = [...hechas, cartas[a].f];
      setHechas(h);
      setVueltas([]);
      if (h.length === FIGURAS.length) {
        setFin(true);
        setTimeout(() => superarMinijuego(dia, donde).then((r) => r.ok && onSuperado?.()), 900);
      }
    } else {
      setBloqueo(true);
      setTimeout(() => {
        setVueltas([]);
        setBloqueo(false);
      }, 800);
    }
  };

  return (
    <div className={`reto reto-memoria ${fin ? "reto-acierto" : ""}`}>
      <p className="reto-etq">🎁 Puerta sorpresa · {nombre}</p>
      <h2 className="reto-pregunta">{fin ? "¡Conseguido! 🎉" : "Encuentra las parejas"}</h2>
      <div className="memoria">
        {cartas.map((c, i) => {
          const vista = vueltas.includes(i) || hechas.includes(c.f);
          return (
            <button
              key={c.id}
              className={`memoria-carta ${vista ? "vuelta" : ""} ${hechas.includes(c.f) ? "hecha" : ""}`}
              onClick={() => tocar(i)}
              aria-label={vista ? c.f : "Carta"}
            >
              <span className="memoria-dorso">✦</span>
              <span className="memoria-cara">{c.f}</span>
            </button>
          );
        })}
      </div>
      <p className="reto-estado">
        {hechas.length} de {FIGURAS.length} parejas
      </p>
    </div>
  );
}
