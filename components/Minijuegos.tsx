"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { superarMinijuego, type DondeReto } from "@/app/reto-acciones";

/** "Me rindo" en los minijuegos: aparece pasado un rato, para que no se quede atascada. */
function useRendirseTras(ms: number) {
  const [puede, setPuede] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setPuede(true), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return puede;
}

function vibrar(p: number | number[]) {
  try {
    navigator.vibrate?.(p);
  } catch {}
}

/** Azar con semilla: la misma puerta da siempre la misma sopa y el mismo desorden. */
function azar(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const semillaDe = (dia: number, texto: string) => [...texto].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261 ^ dia);

/* ---------------- Puzle con foto ---------------- */

export function Puzle({
  dia,
  donde,
  nombre,
  foto,
  piezas,
  onSuperado,
  onRendirse,
}: {
  dia: number;
  donde: DondeReto;
  nombre: number | string;
  foto: string;
  piezas: number;
  onSuperado?: () => void;
  onRendirse: () => void;
}) {
  const n = piezas === 4 ? 4 : 3;
  const total = n * n;
  const [orden, setOrden] = useState<number[]>(() => {
    const r = azar(semillaDe(dia, foto) ^ Date.now());
    let o: number[];
    do {
      o = Array.from({ length: total }, (_, i) => i);
      for (let i = o.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [o[i], o[j]] = [o[j], o[i]];
      }
    } while (o.filter((x, i) => x === i).length > 1);
    return o;
  });
  const [elegida, setElegida] = useState<number | null>(null);
  const [movs, setMovs] = useState(0);
  const [fin, setFin] = useState(false);
  const [verFoto, setVerFoto] = useState(false);
  const puedeRendirse = useRendirseTras(120_000);

  const tocar = (pos: number) => {
    if (fin) return;
    if (elegida === null) return setElegida(pos);
    if (elegida === pos) return setElegida(null);
    const o = [...orden];
    [o[elegida], o[pos]] = [o[pos], o[elegida]];
    setOrden(o);
    setElegida(null);
    setMovs((m) => m + 1);
    vibrar(15);
    if (o.every((x, i) => x === i)) {
      setFin(true);
      vibrar(60);
      setTimeout(() => superarMinijuego(dia, donde).then((r) => r.ok && onSuperado?.()), 1200);
    }
  };

  const bien = orden.filter((x, i) => x === i).length;

  return (
    <div className={`reto reto-puzle ${fin ? "reto-acierto" : ""}`}>
      <p className="reto-etq">🎁 Puerta sorpresa · {nombre}</p>
      <h2 className="reto-pregunta">{fin ? "¡Conseguido! 🎉" : "Recompón la foto"}</h2>
      <p className="reto-ayuda">{fin ? " " : "Toca dos piezas para cambiarlas de sitio"}</p>
      <div className={`puzle-tablero ${fin ? "completo" : ""}`} style={{ "--n": n } as React.CSSProperties}>
        {orden.map((pieza, pos) => (
          <button
            key={pieza}
            className={`puzle-pieza ${elegida === pos ? "elegida" : ""} ${pieza === pos ? "en-su-sitio" : ""}`}
            onClick={() => tocar(pos)}
            aria-label={`Pieza ${pos + 1}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={foto}
              alt=""
              draggable={false}
              style={{ left: `${-(pieza % n) * 100}%`, top: `${-Math.floor(pieza / n) * 100}%` }}
            />
          </button>
        ))}
        {verFoto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt="La foto entera" className="puzle-modelo" />
        )}
      </div>
      <p className="reto-estado">
        {fin ? `En ${movs} movimientos` : `${bien} de ${total} piezas en su sitio`}
      </p>
      {!fin && (
        <button
          className="reto-rendirse"
          onPointerDown={() => setVerFoto(true)}
          onPointerUp={() => setVerFoto(false)}
          onPointerLeave={() => setVerFoto(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          👀 Mantén pulsado para ver la foto
        </button>
      )}
      {!fin && puedeRendirse && (
        <button className="reto-rendirse" onClick={onRendirse}>
          Me rindo
        </button>
      )}
    </div>
  );
}

/* ---------------- Sopa de letras ---------------- */

const DIRS: [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [-1, 1],
];
const RELLENO = "AAAEEEIIOOUUSSRRNNLLTTCCDDMMPBGVÑFHJQYZ";

interface Sopa {
  lado: number;
  letras: string[];
}

function crearSopa(palabras: string[], semilla: number): Sopa {
  const larga = Math.max(...palabras.map((p) => p.length));
  const letrasTotal = palabras.reduce((s, p) => s + p.length, 0);
  for (let lado = Math.min(14, Math.max(8, larga, Math.ceil(Math.sqrt(letrasTotal * 2.2)))); ; lado++) {
    const r = azar(semilla + lado);
    for (let intento = 0; intento < 30; intento++) {
      const g: (string | null)[] = Array(lado * lado).fill(null);
      const ok = [...palabras]
        .sort((a, b) => b.length - a.length)
        .every((p) => {
          for (let k = 0; k < 300; k++) {
            const [dr, dc] = DIRS[Math.floor(r() * DIRS.length)];
            const f0 = Math.floor(r() * lado);
            const c0 = Math.floor(r() * lado);
            const f1 = f0 + dr * (p.length - 1);
            const c1 = c0 + dc * (p.length - 1);
            if (f1 < 0 || f1 >= lado || c1 >= lado) continue;
            const celdas = [...p].map((_, i) => (f0 + dr * i) * lado + c0 + dc * i);
            if (celdas.some((c, i) => g[c] !== null && g[c] !== p[i])) continue;
            celdas.forEach((c, i) => (g[c] = p[i]));
            return true;
          }
          return false;
        });
      if (ok) return { lado, letras: g.map((x) => x ?? RELLENO[Math.floor(r() * RELLENO.length)]) };
    }
    if (lado >= 16) return { lado, letras: Array(lado * lado).fill("A") };
  }
}

/** Celdas en línea recta de a a b (horizontal, vertical o diagonal), o null si no lo están. */
function linea(a: number, b: number, lado: number): number[] | null {
  const fa = Math.floor(a / lado), ca = a % lado, fb = Math.floor(b / lado), cb = b % lado;
  const df = fb - fa, dc = cb - ca;
  if (df !== 0 && dc !== 0 && Math.abs(df) !== Math.abs(dc)) return null;
  const pasos = Math.max(Math.abs(df), Math.abs(dc));
  const sf = Math.sign(df), sc = Math.sign(dc);
  return Array.from({ length: pasos + 1 }, (_, i) => (fa + sf * i) * lado + ca + sc * i);
}

const COLORES_SOPA = 6;

export function SopaLetras({
  dia,
  donde,
  nombre,
  palabras,
  onSuperado,
  onRendirse,
}: {
  dia: number;
  donde: DondeReto;
  nombre: number | string;
  palabras: string[];
  onSuperado?: () => void;
  onRendirse: () => void;
}) {
  const sopa = useMemo(() => crearSopa(palabras, semillaDe(dia, palabras.join("|"))), [dia, palabras]);
  const [halladas, setHalladas] = useState<{ palabra: string; celdas: number[] }[]>([]);
  const [inicio, setInicio] = useState<number | null>(null);
  const [actual, setActual] = useState<number | null>(null);
  const [mal, setMal] = useState(false);
  const arrastrando = useRef(false);
  const fin = halladas.length === palabras.length;
  const puedeRendirse = useRendirseTras(150_000);

  const marcada = useMemo(() => {
    const m = new Map<number, number>();
    halladas.forEach((h, i) => h.celdas.forEach((c) => m.set(c, i % COLORES_SOPA)));
    return m;
  }, [halladas]);
  const seleccion = inicio !== null ? (linea(inicio, actual ?? inicio, sopa.lado) ?? [inicio]) : [];

  const comprobar = (a: number, b: number) => {
    const celdas = linea(a, b, sopa.lado);
    if (!celdas) return false;
    const texto = celdas.map((c) => sopa.letras[c]).join("");
    const al_reves = [...texto].reverse().join("");
    const palabra = palabras.find((p) => (p === texto || p === al_reves) && !halladas.some((h) => h.palabra === p));
    if (!palabra) return false;
    const nuevas = [...halladas, { palabra, celdas }];
    setHalladas(nuevas);
    vibrar(40);
    if (nuevas.length === palabras.length) {
      vibrar(80);
      setTimeout(() => superarMinijuego(dia, donde).then((r) => r.ok && onSuperado?.()), 1200);
    }
    return true;
  };

  const terminar = (a: number, b: number) => {
    if (!comprobar(a, b)) {
      setMal(true);
      setTimeout(() => setMal(false), 400);
      vibrar([20, 30, 20]);
    }
    setInicio(null);
    setActual(null);
  };

  const celdaEn = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const i = el?.closest<HTMLElement>("[data-celda]")?.dataset.celda;
    return i === undefined ? null : Number(i);
  };

  const abajo = (e: React.PointerEvent) => {
    if (fin) return;
    const c = celdaEn(e.clientX, e.clientY);
    if (c === null) return;
    // Segundo toque de "toca la primera letra y luego la última".
    if (inicio !== null && !arrastrando.current && c !== inicio) return terminar(inicio, c);
    arrastrando.current = true;
    setInicio(c);
    setActual(c);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const mover = (e: React.PointerEvent) => {
    if (!arrastrando.current) return;
    const c = celdaEn(e.clientX, e.clientY);
    if (c !== null && c !== actual) setActual(c);
  };
  const arriba = () => {
    if (!arrastrando.current) return;
    arrastrando.current = false;
    // Si solo tocó una letra, se queda marcada esperando la última.
    if (inicio !== null && actual !== null && actual !== inicio) terminar(inicio, actual);
  };

  return (
    <div className={`reto reto-sopa ${fin ? "reto-acierto" : ""}`}>
      <p className="reto-etq">🎁 Puerta sorpresa · {nombre}</p>
      <h2 className="reto-pregunta">{fin ? "¡Todas encontradas! 🎉" : "Sopa de letras"}</h2>
      <p className="reto-ayuda">{fin ? " " : "Desliza el dedo sobre la palabra, o toca su primera y su última letra"}</p>
      <div
        className={`sopa-rejilla ${mal ? "sacudir" : ""}`}
        style={{ "--lado": sopa.lado } as React.CSSProperties}
        onPointerDown={abajo}
        onPointerMove={mover}
        onPointerUp={arriba}
        onPointerCancel={arriba}
      >
        {sopa.letras.map((l, i) => (
          <span
            key={i}
            data-celda={i}
            className={`sopa-celda ${marcada.has(i) ? `hallada c${marcada.get(i)}` : ""} ${seleccion.includes(i) ? "elegida" : ""}`}
          >
            {l}
          </span>
        ))}
      </div>
      <ul className="sopa-palabras">
        {palabras.map((p) => {
          const i = halladas.findIndex((h) => h.palabra === p);
          return (
            <li key={p} className={i >= 0 ? `hallada c${i % COLORES_SOPA}` : ""}>
              {p}
            </li>
          );
        })}
      </ul>
      <p className="reto-estado">
        {halladas.length} de {palabras.length} palabras
      </p>
      {!fin && puedeRendirse && (
        <button className="reto-rendirse" onClick={onRendirse}>
          Me rindo
        </button>
      )}
    </div>
  );
}
