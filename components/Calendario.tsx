"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PuertaResumen } from "@/lib/tipos";
import { textoQueda, useRelojServidor } from "./useRelojServidor";
import { Luces } from "./Luces";
import { ControlesNieve } from "./Nieve";
import { SelectorTema } from "./SelectorTema";
import { borrarVistas, leerVistas } from "./vistas";
import { leerLeidas } from "./vistas-contestaciones";
import { reiniciarRetosDemo } from "@/app/reto-acciones";
import { apuntarIntento } from "@/app/intentos-acciones";
import { diaDe, duracionBaneo, guardarExpediente, intentar, leerExpediente, puertaMasAcosada, type Expediente } from "./travesuras";

const ANCHAS = new Set([7, 13, 19]);
const ALTAS = new Set([2, 16]);
const DIA = 86_400_000;

export function Calendario({
  nombre,
  puertas,
  ahoraServidor,
  terminado,
  obligarOrden,
  luces,
  nieve = false,
  base = "",
  etiqueta,
  reiniciable = false,
  conVale = [],
  conLugar = [],
  contestaciones = [],
  zona = "Europe/Madrid",
  rincon,
  pie,
}: {
  /** Lo que el servidor quiera añadir bajo la cabecera y al final (racha, avisos…). */
  rincon?: React.ReactNode;
  pie?: React.ReactNode;
  nombre: string;
  puertas: PuertaResumen[];
  ahoraServidor: number;
  terminado: boolean;
  obligarOrden: boolean;
  luces: boolean;
  nieve?: boolean;
  /** Prefijo de las rutas: "" para el calendario real, "/demo" para la versión de prueba. */
  base?: string;
  etiqueta?: string;
  /** Solo la demo: botón para cerrar otra vez todas las puertas cuando ya se han abierto. */
  reiniciable?: boolean;
  /** Puertas ya disponibles que traen un vale o un sitio del mapa: los botones salen al abrir una. */
  conVale?: number[];
  conLugar?: number[];
  /** Lo que le has contestado a sus notitas (dia 25 = puerta secreta): sale un 💌 hasta que lo lea en la puerta. */
  contestaciones?: { dia: number; clave: string }[];
  /** Zona horaria del calendario: a medianoche de aquí se perdonan los intentos de abrir antes de tiempo. */
  zona?: string;
}) {
  const router = useRouter();
  const t = useRelojServidor(ahoraServidor);
  const [sobre, setSobre] = useState<"cerrado" | "abriendo" | "fuera">("cerrado");
  const [vistas, setVistas] = useState<number[]>([]);
  const [abriendo, setAbriendo] = useState<number | null>(null);
  const [aviso, setAviso] = useState<{ dia: number; texto: string; nivel: number; favorita?: boolean; n: number } | null>(null);
  const [expediente, setExpediente] = useState<Expediente | null>(null);
  const [resaltada, setResaltada] = useState<number | null>(null);
  const [leidas, setLeidas] = useState<string[] | null>(null);
  const temporizadorAviso = useRef<ReturnType<typeof setTimeout>>(undefined);
  const refrescado = useRef(false);

  useEffect(() => {
    setVistas(leerVistas(base));
    setExpediente(leerExpediente(base, ahoraServidor, zona));
    setLeidas(leerLeidas(base));
    try {
      if (sessionStorage.getItem(`sobre-abierto${base}`)) setSobre("fuera");
    } catch {}
  }, [base]);

  // Si cambia el día con la página abierta, todo perdonado.
  const diaHoy = diaDe(t, zona);
  useEffect(() => {
    if (expediente && expediente.dia !== diaHoy) setExpediente(leerExpediente(base, t, zona));
  }, [diaHoy, expediente, base, t, zona]);

  const baneada = !!expediente && expediente.dia === diaHoy && expediente.banHasta > t;

  const hoy = useMemo(
    () => puertas.find((p) => p.abierta && t - p.apertura < DIA && t >= p.apertura)?.dia ?? null,
    [puertas, t],
  );
  const siguiente = useMemo(
    () =>
      puertas
        .filter((p) => !p.abierta)
        .sort((a, b) => a.apertura - b.apertura)[0] ?? null,
    [puertas],
  );

  // Cuando llega la hora de la siguiente puerta, se vuelve a preguntar al servidor.
  useEffect(() => {
    if (siguiente && t >= siguiente.apertura && !refrescado.current) {
      refrescado.current = true;
      setTimeout(() => {
        refrescado.current = false;
        router.refresh();
      }, 1500);
    }
  }, [t, siguiente, router]);

  function abrirSobre() {
    setSobre("abriendo");
    try {
      sessionStorage.setItem(`sobre-abierto${base}`, "1");
    } catch {}
    setTimeout(() => {
      setSobre("fuera");
      window.dispatchEvent(new Event("sobre-fuera"));
    }, 3000);
  }

  function avisar(dia: number, texto: string, nivel = 1, favorita = false) {
    setAviso((a) => ({ dia, texto, nivel, favorita, n: (a?.n ?? 0) + 1 }));
    clearTimeout(temporizadorAviso.current);
    temporizadorAviso.current = setTimeout(
      () => {
        setAviso(null);
        setResaltada(null);
      },
      Math.min(5500, Math.max(2800, 1500 + texto.length * 45)),
    );
  }

  function tocar(p: PuertaResumen) {
    // Cada toque a una puerta que aún no toca se apunta, también estando baneada.
    if (!base && !p.abierta && !terminado) apuntarIntento(p.dia).catch(() => {});
    if (abriendo || baneada) return;
    if (p.abierta) {
      const pendiente = obligarOrden
        ? puertas.filter((q) => q.abierta && q.dia < p.dia && !vistas.includes(q.dia)).sort((a, b) => a.dia - b.dia)[0]
        : undefined;
      if (pendiente) {
        setResaltada(pendiente.dia);
        avisar(p.dia, `¡Eh, sin saltarse ninguna! Antes abre la puerta ${pendiente.dia} 😉`);
        return;
      }
      setAbriendo(p.dia);
      router.prefetch(`${base}/puerta/${p.dia}`);
      setTimeout(() => router.push(`${base}/puerta/${p.dia}`), 750);
      return;
    }
    if (terminado) {
      avisar(p.dia, "El calendario ya terminó 🎄");
      return;
    }
    const e = leerExpediente(base, t, zona);
    const r = intentar(e, p.dia, p.apertura - t, t);
    guardarExpediente(base, e);
    setExpediente(e);
    if (r.tipo === "baneo") {
      clearTimeout(temporizadorAviso.current);
      setAviso(null);
      setResaltada(null);
    } else {
      avisar(p.dia, r.texto, r.nivel, r.favorita);
    }
  }

  function reiniciar() {
    borrarVistas(base);
    reiniciarRetosDemo().catch(() => {});
    try {
      sessionStorage.removeItem(`sobre-abierto${base}`);
    } catch {}
    setVistas([]);
    setSobre("cerrado");
    window.scrollTo({ top: 0 });
  }

  // Puertas con una contestación tuya que aún no ha leído en este aparato.
  const conCarta = useMemo(
    () => (leidas ? [...new Set(contestaciones.filter((c) => !leidas.includes(c.clave)).map((c) => c.dia))].sort((a, b) => a - b) : []),
    [contestaciones, leidas],
  );

  const todasVistas = puertas.every((p) => vistas.includes(p.dia));

  // La que toca abrir ahora: la primera ya disponible que aún no se ha abierto en este móvil.
  const toca = useMemo(
    () => (abriendo ? null : (puertas.filter((p) => p.abierta && !vistas.includes(p.dia)).sort((a, b) => a.dia - b.dia)[0]?.dia ?? null)),
    [puertas, vistas, abriendo],
  );

  // En cuanto se sabe qué puerta toca, se descargan su página y sus fotos para que al abrirla no haya tirones.
  // El servidor solo da la lista si esa puerta ya se puede abrir.
  const precargadas = useRef(new Set<number>());
  useEffect(() => {
    if (!toca || precargadas.current.has(toca)) return;
    precargadas.current.add(toca);
    router.prefetch(`${base}/puerta/${toca}`);
    fetch(`${base || "/api"}/precarga/${toca}`)
      .then((r) => (r.ok ? r.json() : { imagenes: [] }))
      .then(({ imagenes }: { imagenes: string[] }) => {
        for (const url of imagenes) {
          const img = new Image();
          img.decoding = "async";
          img.src = url;
        }
      })
      .catch(() => {});
  }, [toca, base, router]);

  let cabecera: string;
  if (terminado) cabecera = "Gracias por abrir las 24 puertas conmigo ❤";
  else if (!siguiente) cabecera = "¡Feliz Nochebuena! Ya están todas abiertas";
  else if (puertas.every((p) => !p.abierta)) cabecera = `La primera puerta se abre en ${textoQueda(siguiente.apertura - t)}`;
  else cabecera = `La siguiente puerta se abre en ${textoQueda(siguiente.apertura - t)}`;

  return (
    <>
      {sobre !== "fuera" && (
        <div className={`portada ${sobre === "abriendo" ? "portada-abriendo" : ""}`}>
          <button className="sobre" onClick={abrirSobre} aria-label="Abrir el sobre">
            <span className="sobre-fondo" />
            <span className="sobre-carta">
              <span className="sobre-para">Para</span>
              <span className="sobre-nombre">{nombre}</span>
            </span>
            <span className="sobre-frente" />
            <span className="sobre-solapa" />
            <span className="sobre-sello" aria-hidden>❤</span>
          </button>
          <p className="portada-pista">Toca el sobre</p>
        </div>
      )}

      <main className="calendario">
        <header className="cabecera">
          {etiqueta && <p className="cabecera-etiqueta">{etiqueta}</p>}
          <p className="cabecera-para">Para {nombre}</p>
          <h1>Calendario de adviento</h1>
          <p className="cabecera-estado" aria-live="polite">{cabecera}</p>
          {rincon}
          {conCarta.length > 0 && (
            <p className="aviso-contestacion">
              <Link href={conCarta[0] === 25 ? `${base}/secreta#contestacion` : `${base}/puerta/${conCarta[0]}#contestacion`}>
                💌 Te he contestado{" "}
                {conCarta.length === 1
                  ? conCarta[0] === 25
                    ? "en la puerta secreta"
                    : `en la puerta ${conCarta[0]}`
                  : `en las puertas ${conCarta.map((d) => (d === 25 ? "secreta" : d)).join(", ").replace(/, ([^,]*)$/, " y $1")}`}
              </Link>
            </p>
          )}
        </header>

        {luces && <Luces />}

        <div className="rejilla">
          {puertas.map((p) => {
            const clases = [
              "puerta",
              `color-${p.dia % 4}`,
              p.dia === 24 ? "grande" : ANCHAS.has(p.dia) ? "ancha" : ALTAS.has(p.dia) ? "alta" : "",
              p.abierta ? "disponible" : "bloqueada",
              p.dia === hoy ? "hoy" : "",
              p.dia === toca ? "toca" : "",
              vistas.includes(p.dia) ? "vista" : "",
              abriendo === p.dia ? "abriendo" : "",
              aviso?.dia === p.dia ? (aviso.n % 2 ? "sacudir" : "sacudir sacudir-otra") : "",
              aviso?.dia === p.dia ? `fuerza-${aviso.nivel}` : "",
              resaltada === p.dia ? "resaltada" : "",
            ].join(" ");
            return (
              <button key={p.dia} className={clases} onClick={() => tocar(p)} aria-label={`Puerta ${p.dia}${p.abierta ? "" : ", cerrada"}`}>
                <span className="puerta-hueco" aria-hidden>
                  <span className="puerta-brillo">✦</span>
                </span>
                <span className="puerta-hoja">
                  <span className="puerta-num">{p.dia}</span>
                  {!p.abierta && <span className="puerta-candado" aria-hidden>🔒</span>}
                  {p.dia === toca && <span className="puerta-reflejo" aria-hidden />}
                  {conCarta.includes(p.dia) && <span className="puerta-carta" aria-label="Tienes contestación">💌</span>}
                  {p.dia === hoy ? <span className="puerta-hoy">hoy</span> : p.dia === toca && <span className="puerta-hoy">ábreme</span>}
                  <span className="puerta-pomo" aria-hidden />
                </span>
              </button>
            );
          })}
        </div>

        {reiniciable && todasVistas && (
          <div className="reiniciar">
            <p>¡Las 24 abiertas! 🎉</p>
            <button className="boton" onClick={reiniciar}>
              Cerrar todas y empezar de nuevo
            </button>
          </div>
        )}

        {vistas.some((d) => d >= 1 && d <= 24) && (
          <nav className="extras-enlaces" aria-label="Tus cosas">
            <Link href={`${base}/pegatinas`}>⭐ Pegatinas</Link>
            {vistas.some((d) => conVale.includes(d)) && <Link href={`${base}/cartera`}>👛 Cartera</Link>}
            {vistas.some((d) => conLugar.includes(d)) && <Link href={`${base}/mapa`}>🗺️ Mapa</Link>}
          </nav>
        )}

        <SelectorTema base={base} />
        {nieve && <ControlesNieve />}

        {expediente && expediente.dia === diaHoy && expediente.baneos >= 3 && !baneada && (
          <p className="expediente-nota">📁 Expediente abierto: {expediente.intentos} intentos de apertura ilegal hoy</p>
        )}
        {pie}
      </main>

      {aviso && !baneada && (
        <div key={aviso.n} className={`aviso aviso-nivel-${aviso.nivel} ${aviso.favorita ? "aviso-favorita" : ""}`} role="status">
          {aviso.favorita && <span className="aviso-corazon" aria-hidden>❤</span>}
          {aviso.texto}
        </div>
      )}

      {baneada && expediente && <Baneo expediente={expediente} t={t} />}
    </>
  );
}

function Baneo({ expediente: e, t }: { expediente: Expediente; t: number }) {
  const queda = Math.max(0, Math.ceil((e.banHasta - t) / 1000));
  const total = duracionBaneo(e.baneos) / 1000;
  const mm = Math.floor(queda / 60);
  const ss = String(queda % 60).padStart(2, "0");
  const castigo = total < 60 ? `${total} segundos` : total === 60 ? "1 minuto" : `${total / 60} minutos`;
  const acosada = puertaMasAcosada(e);
  return (
    <div className="baneo" role="alertdialog" aria-modal="true" aria-labelledby="baneo-sello">
      <div className="baneo-tarjeta">
        <p className="baneo-sello" id="baneo-sello">
          Baneada
        </p>
        <p className="baneo-texto">
          Intento de apertura ilegal detectado.
          <br />
          Castigo: <strong>{castigo}</strong> sin poder tocar ninguna puerta.
        </p>
        <p className="baneo-cuenta" aria-live="off">
          {mm}:{ss}
        </p>
        <div className="baneo-barra" aria-hidden>
          <span style={{ width: `${(queda / total) * 100}%` }} />
        </div>
        {e.baneos > 1 && <p className="baneo-reincidente">Baneo nº {e.baneos} de hoy. Cada vez dura el doble 😇</p>}
        {e.baneos >= 3 && (
          <div className="expediente">
            <p className="expediente-titulo">📁 Expediente de delitos navideños</p>
            <dl>
              <dt>Intentos de apertura ilegal</dt>
              <dd>{e.intentos}</dd>
              <dt>Baneos</dt>
              <dd>{e.baneos}</dd>
              {acosada !== null && (
                <>
                  <dt>Puerta más acosada</dt>
                  <dd>la {acosada}</dd>
                </>
              )}
            </dl>
            <p className="expediente-pie">Mañana se archiva. Papá Noel es comprensivo… a veces.</p>
          </div>
        )}
      </div>
    </div>
  );
}
