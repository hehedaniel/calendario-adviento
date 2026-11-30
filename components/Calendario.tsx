"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PuertaResumen } from "@/lib/tipos";
import { textoQueda, useRelojServidor } from "./useRelojServidor";
import { Luces } from "./Luces";
import { ControlesNieve } from "./Nieve";
import { SelectorTema } from "./SelectorTema";
import { borrarVistas, leerVistas } from "./vistas";
import { reiniciarRetosDemo } from "@/app/reto-acciones";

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
}: {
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
}) {
  const router = useRouter();
  const t = useRelojServidor(ahoraServidor);
  const [sobre, setSobre] = useState<"cerrado" | "abriendo" | "fuera">("cerrado");
  const [vistas, setVistas] = useState<number[]>([]);
  const [abriendo, setAbriendo] = useState<number | null>(null);
  const [aviso, setAviso] = useState<{ dia: number; texto: string } | null>(null);
  const [resaltada, setResaltada] = useState<number | null>(null);
  const temporizadorAviso = useRef<ReturnType<typeof setTimeout>>(undefined);
  const refrescado = useRef(false);

  useEffect(() => {
    setVistas(leerVistas(base));
    try {
      if (sessionStorage.getItem(`sobre-abierto${base}`)) setSobre("fuera");
    } catch {}
  }, [base]);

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
    setTimeout(() => setSobre("fuera"), 3000);
  }

  function avisar(dia: number, texto: string) {
    setAviso({ dia, texto });
    clearTimeout(temporizadorAviso.current);
    temporizadorAviso.current = setTimeout(() => {
      setAviso(null);
      setResaltada(null);
    }, 2800);
  }

  function tocar(p: PuertaResumen) {
    if (abriendo) return;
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
    avisar(p.dia, terminado ? "El calendario ya terminó 🎄" : `Paciencia… se abre en ${textoQueda(p.apertura - t)}`);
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
              aviso?.dia === p.dia ? "sacudir" : "",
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

        <SelectorTema base={base} />
        {nieve && <ControlesNieve />}
      </main>

      {aviso && (
        <div className="aviso" role="status">
          {aviso.texto}
        </div>
      )}
    </>
  );
}
