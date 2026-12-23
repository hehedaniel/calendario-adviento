"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { canjearVale } from "@/app/cartera-acciones";
import type { Lugar } from "@/lib/tipos";
import { leerVistas } from "./vistas";
import { BASE_PANEL } from "@/lib/nombres";
import { EnLinea, TextoConFormato } from "./Formato";

export interface ExtraDia {
  dia: number;
  titulo: string;
  pegatina: string;
  lugar?: Lugar;
  vales: { i: number; texto: string; detalle?: string }[];
}

/**
 * De lo que manda el servidor (puertas ya disponibles), solo se enseña lo de las que ha abierto en este móvil.
 * Si el móvil no recuerda ninguna (otro aparato, caché borrada), se enseña todo lo disponible.
 */
const etiqueta = (dia: number) => (dia > 30 ? `✎${dia - 30}` : String(dia));

function useAbiertas(extras: ExtraDia[], base: string) {
  const [vistas, setVistas] = useState<number[] | null>(null);
  useEffect(() => setVistas(leerVistas(base)), [base]);
  return useMemo(() => {
    if (base === BASE_PANEL) return extras;
    if (vistas === null) return null;
    if (!vistas.length) return extras;
    return extras.filter((e) => vistas.includes(e.dia));
  }, [extras, vistas, base]);
}

function Cabecera({ base, titulo, texto }: { base: string; titulo: string; texto: React.ReactNode }) {
  return (
    <>
      <Link href={base || "/"} className="boton-volver arriba">
        {base === BASE_PANEL ? "← Configuración" : "← Calendario"}
      </Link>
      {base === BASE_PANEL && <p className="panel-aviso-vista">Vista del panel: salen todas las puertas y los días preparados (✎). Ella solo ve lo que ya ha abierto.</p>}
      <header className="album-cabecera">
        <h1>{titulo}</h1>
        <p>{texto}</p>
      </header>
    </>
  );
}

/* ---------------- Cartera de vales ---------------- */

const fecha = (t: number) => new Date(t).toLocaleDateString("es-ES", { day: "numeric", month: "long" });

export function Cartera({
  extras,
  canjes: iniciales,
  base,
  soloLectura = false,
}: {
  extras: ExtraDia[];
  canjes: Record<string, number>;
  base: string;
  /** Copia para siempre: los canjes nuevos los recuerda su móvil (el aviso por Telegram te llega igual). */
  soloLectura?: boolean;
}) {
  const abiertas = useAbiertas(extras, base);
  const panel = base === BASE_PANEL;
  const demo = !!base && !panel;
  const [canjes, setCanjes] = useState(iniciales);
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [error, setError] = useState(false);

  const claveLocal = demo ? "demo-canjes" : soloLectura ? "canjes-locales" : null;
  useEffect(() => {
    if (!claveLocal) return;
    try {
      const locales = JSON.parse(localStorage.getItem(claveLocal) || "{}");
      setCanjes((c) => (demo ? locales : { ...locales, ...c }));
    } catch {}
  }, [claveLocal, demo]);

  const vales = (abiertas ?? []).flatMap((e) => e.vales.map((v) => ({ ...v, dia: e.dia, clave: `${String(e.dia).padStart(2, "0")}-${v.i}` })));
  const libres = vales.filter((v) => !canjes[v.clave]).length;

  const canjearlo = async (dia: number, i: number, clave: string) => {
    if (panel) return; // en el panel solo se mira: los canjes de verdad los hace ella
    setError(false);
    let t = Date.now();
    if (!demo) {
      const r = await canjearVale(dia, i).catch(() => ({ ok: false, t: undefined }));
      if (!r.ok || !r.t) return setError(true);
      t = r.t;
    }
    if (claveLocal) {
      try {
        const n = JSON.parse(localStorage.getItem(claveLocal) || "{}");
        localStorage.setItem(claveLocal, JSON.stringify({ ...n, [clave]: t }));
      } catch {}
    }
    setCanjes((c) => ({ ...c, [clave]: t }));
    setConfirmar(null);
    try {
      navigator.vibrate?.(60);
    } catch {}
  };

  return (
    <main className="album extras">
      <Cabecera
        base={base}
        titulo="Tu cartera 👛"
        texto={vales.length ? `${libres} vale${libres === 1 ? "" : "s"} por usar` : "Aquí se guardan los vales que vayas encontrando"}
      />
      {abiertas && vales.length === 0 && <p className="album-vacio">Todavía no hay vales… alguna puerta traerá uno 😉</p>}
      <div className="cartera">
        {vales.map((v) => {
          const usado = canjes[v.clave];
          return (
            <div key={v.clave} className={`bloque bloque-vale cartera-vale ${usado ? "usado" : ""}`}>
              <span className="vale-etq">Vale por</span>
              <span className="vale-texto">{v.texto}</span>
              {v.detalle && <span className="vale-detalle"><EnLinea texto={v.detalle} /></span>}
              <span className="cartera-dia">{v.dia > 30 ? `Día preparado ${v.dia - 30}` : `Puerta ${v.dia}`}</span>
              {usado ? (
                <span className="cartera-sello">Canjeado el {fecha(usado)}</span>
              ) : confirmar === v.clave ? (
                <span className="cartera-confirmar">
                  <span>¿Lo canjeas ahora? Enséñale esta pantalla 😏</span>
                  <button className="boton" onClick={() => canjearlo(v.dia, v.i, v.clave)}>
                    Sí, canjear
                  </button>
                  <button className="reto-rendirse" onClick={() => setConfirmar(null)}>
                    Mejor luego
                  </button>
                </span>
              ) : (
                <button className="boton" onClick={() => setConfirmar(v.clave)}>
                  Canjear
                </button>
              )}
            </div>
          );
        })}
      </div>
      {error && <p className="reto-pista">No se ha podido canjear. Prueba otra vez.</p>}
    </main>
  );
}

/* ---------------- Álbum de pegatinas ---------------- */

const giro = (d: number) => ((d * 53) % 21) - 10;

export function Pegatinas({ extras, base }: { extras: ExtraDia[]; base: string }) {
  const abiertas = useAbiertas(extras, base);
  const por = new Map((abiertas ?? []).filter((e) => e.dia <= 24).map((e) => [e.dia, e]));
  const [vista, setVista] = useState<ExtraDia | null>(null);
  const n = por.size;
  return (
    <main className="album extras">
      <Cabecera
        base={base}
        titulo="Álbum de pegatinas"
        texto={n === 24 ? "¡Álbum completo! 🎉" : `${n} de 24 · cada puerta te da una`}
      />
      <div className="pegatinas">
        {Array.from({ length: 24 }, (_, i) => i + 1).map((d) => {
          const e = por.get(d);
          return e ? (
            <button key={d} className="pegatina" style={{ rotate: `${giro(d)}deg` }} onClick={() => setVista(e)} aria-label={`Pegatina ${d}`}>
              <span className="pegatina-dibujo">{e.pegatina}</span>
              <span className="pegatina-num">{d}</span>
            </button>
          ) : (
            <span key={d} className="pegatina hueco" aria-label={`Hueco ${d}`}>
              {d}
            </span>
          );
        })}
      </div>
      {base === BASE_PANEL && (abiertas ?? []).some((e) => e.dia > 30) && (
        <>
          <p className="panel-aviso-vista">Días preparados (aún sin puerta):</p>
          <div className="pegatinas">
            {(abiertas ?? [])
              .filter((e) => e.dia > 30)
              .map((e) => (
                <button key={e.dia} className="pegatina" style={{ rotate: `${giro(e.dia)}deg` }} onClick={() => setVista(e)} aria-label={`Día preparado ${e.dia - 30}`}>
                  <span className="pegatina-dibujo">{e.pegatina}</span>
                  <span className="pegatina-num">{etiqueta(e.dia)}</span>
                </button>
              ))}
          </div>
        </>
      )}
      {vista && (
        <p className="pegatina-info" onClick={() => setVista(null)}>
          <span>{vista.pegatina}</span> {vista.dia > 30 ? `Día preparado ${vista.dia - 30}` : `Puerta ${vista.dia}`} · {vista.titulo}
        </p>
      )}
    </main>
  );
}

/* ---------------- Mapa de recuerdos ---------------- */

const TESELA = 256;
const aPixel = (lat: number, lon: number, z: number) => {
  const escala = TESELA * 2 ** z;
  const s = Math.sin((lat * Math.PI) / 180);
  return { x: ((lon + 180) / 360) * escala, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * escala };
};

export function MapaRecuerdos({ extras, base }: { extras: ExtraDia[]; base: string }) {
  const abiertas = useAbiertas(extras, base);
  const lugares = (abiertas ?? []).filter((e): e is ExtraDia & { lugar: Lugar } => !!e.lugar);
  const completo = !!abiertas?.some((e) => e.dia === 24);
  const caja = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(340);
  const [extraZoom, setExtraZoom] = useState(0);
  const [mover, setMover] = useState({ x: 0, y: 0 });
  const [elegido, setElegido] = useState<number | null>(null);
  const arrastre = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const alto = Math.round(Math.min(520, ancho * 1.15));

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAncho(el.clientWidth));
    ro.observe(el);
    setAncho(el.clientWidth);
    return () => ro.disconnect();
  }, [lugares.length]);

  // El zoom que hace que quepan todos los sitios.
  const zoomBase = useMemo(() => {
    if (lugares.length < 2) return 13;
    for (let z = 16; z > 2; z--) {
      const ps = lugares.map((l) => aPixel(l.lugar.lat, l.lugar.lon, z));
      const w = Math.max(...ps.map((p) => p.x)) - Math.min(...ps.map((p) => p.x));
      const h = Math.max(...ps.map((p) => p.y)) - Math.min(...ps.map((p) => p.y));
      if (w <= ancho - 70 && h <= alto - 90) return z;
    }
    return 2;
  }, [lugares, ancho, alto]);
  const z = Math.max(2, Math.min(18, zoomBase + extraZoom));

  if (!abiertas) return <main className="album extras" />;

  const ps = lugares.map((l) => aPixel(l.lugar.lat, l.lugar.lon, z));
  const cx = ps.length ? (Math.min(...ps.map((p) => p.x)) + Math.max(...ps.map((p) => p.x))) / 2 - mover.x : 0;
  const cy = ps.length ? (Math.min(...ps.map((p) => p.y)) + Math.max(...ps.map((p) => p.y))) / 2 - mover.y : 0;
  const ox = cx - ancho / 2;
  const oy = cy - alto / 2;
  const n = 2 ** z;
  const teselas: { x: number; y: number; src: string }[] = [];
  for (let tx = Math.floor(ox / TESELA); tx <= Math.floor((ox + ancho) / TESELA); tx++)
    for (let ty = Math.max(0, Math.floor(oy / TESELA)); ty <= Math.min(n - 1, Math.floor((oy + alto) / TESELA)); ty++)
      teselas.push({ x: tx, y: ty, src: `https://tile.openstreetmap.org/${z}/${((tx % n) + n) % n}/${ty}.png` });

  const puntos = ps.map((p) => ({ x: p.x - ox, y: p.y - oy }));
  const camino = puntos.filter((_, i) => lugares[i].dia <= 24).map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const sel = lugares.find((l) => l.dia === elegido);
  const zoom = (d: number) => {
    setExtraZoom((e) => e + d);
    setMover((m) => ({ x: m.x * 2 ** d, y: m.y * 2 ** d }));
  };

  return (
    <main className="album extras">
      <Cabecera
        base={base}
        titulo={completo ? "Nuestro camino ✨" : "Mapa de recuerdos"}
        texto={
          lugares.length === 0
            ? "Algunas puertas desbloquean un sitio nuestro"
            : completo
              ? `Los ${lugares.length} sitios, uno detrás de otro`
              : `${lugares.length} sitio${lugares.length === 1 ? "" : "s"} desbloqueado${lugares.length === 1 ? "" : "s"} · el 24 verás el camino entero`
        }
      />
      {lugares.length === 0 ? (
        <p className="album-vacio">El mapa está en blanco… por ahora 🗺️</p>
      ) : (
        <>
          <div
            ref={caja}
            className={`mapa ${completo ? "completo" : ""}`}
            style={{ height: alto }}
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest("button")) return;
              arrastre.current = { x: e.clientX, y: e.clientY, ox: mover.x, oy: mover.y };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const a = arrastre.current;
              if (a) setMover({ x: a.ox + e.clientX - a.x, y: a.oy + e.clientY - a.y });
            }}
            onPointerUp={() => (arrastre.current = null)}
            onPointerCancel={() => (arrastre.current = null)}
          >
            {teselas.map((t) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${z}-${t.x}-${t.y}`}
                src={t.src}
                alt=""
                className="mapa-tesela"
                draggable={false}
                onError={(e) => (e.currentTarget.style.visibility = "hidden")}
                style={{ left: t.x * TESELA - ox, top: t.y * TESELA - oy }}
              />
            ))}
            <svg className="mapa-capa" width={ancho} height={alto} aria-hidden>
              {camino.includes("L") && <path d={camino} className="mapa-camino" pathLength={1} />}
            </svg>
            {lugares.map((l, i) => (
              <button
                key={l.dia}
                className={`mapa-chincheta ${elegido === l.dia ? "elegida" : ""}`}
                style={{ left: puntos[i].x, top: puntos[i].y }}
                onClick={() => setElegido(elegido === l.dia ? null : l.dia)}
                aria-label={l.lugar.nombre}
              >
                {etiqueta(l.dia)}
              </button>
            ))}
            <div className="mapa-zoom">
              <button onClick={() => zoom(1)} aria-label="Acercar">＋</button>
              <button onClick={() => zoom(-1)} aria-label="Alejar">－</button>
            </div>
            <span className="mapa-credito">© OpenStreetMap</span>
          </div>
          {sel ? (
            <div className="mapa-ficha">
              <strong>
                {etiqueta(sel.dia)} · {sel.lugar.nombre}
              </strong>
              {sel.lugar.nota && <TextoConFormato texto={sel.lugar.nota} />}
            </div>
          ) : (
            <p className="reto-ayuda">Toca una chincheta para ver qué pasó allí</p>
          )}
          <ol className="mapa-lista">
            {lugares.map((l) => (
              <li key={l.dia}>
                <button onClick={() => setElegido(l.dia)}>
                  <strong>{etiqueta(l.dia)}</strong> {l.lugar.nombre}
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
    </main>
  );
}
