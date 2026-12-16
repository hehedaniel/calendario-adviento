"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import type { Apertura, RetoPublico } from "@/lib/tipos";
import { RetoPuerta } from "./RetoPuerta";
import { apuntarApertura } from "@/app/registro-acciones";
import { avisarVisita } from "./ApuntarVisita";
import { leerVistas, marcarVista } from "./vistas";
import { BolaNieve, Calcetin, Cascanueces, Copo, Estrella, Galleta, Llave, Muneco, Pergamino, Puzle, Vaho, Velas } from "./AperturasNuevas";

type Modo = Exclude<Apertura, "auto">;
type Fase = "comprobando" | "orden" | "reto" | "revelando" | "cargando" | "contenido";

/** Espera a que las imágenes del contenido estén descargadas y decodificadas (con un tope, por si la red va mal). */
function imagenesListas(caja: HTMLElement | null, tope = 4000): Promise<void> {
  const imgs = Array.from(caja?.querySelectorAll("img") ?? []);
  const todas = Promise.all(imgs.map((i) => i.decode().catch(() => {})));
  return Promise.race([todas.then(() => {}), new Promise<void>((r) => setTimeout(r, tope))]);
}

const ORO = ["#e8cf8a", "#c9a14a", "#fff4d0", "#b3263a", "#f6ecd9"];

function canones() {
  const fin = Date.now() + 2500;
  const lanzar = () => {
    confetti({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0, y: 0.7 }, colors: ORO });
    confetti({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1, y: 0.7 }, colors: ORO });
    if (Date.now() < fin) requestAnimationFrame(lanzar);
  };
  lanzar();
}

function destellos(grande: boolean) {
  if (grande) canones();
  const estrella = { shapes: ["star" as const], colors: ORO, ticks: 120, gravity: 0.6, scalar: 1.1 };
  confetti({ ...estrella, particleCount: grande ? 120 : 45, spread: grande ? 120 : 80, startVelocity: grande ? 45 : 30, origin: { y: 0.45 } });
  setTimeout(() => confetti({ ...estrella, particleCount: grande ? 60 : 20, spread: 360, startVelocity: 18, origin: { y: 0.4 }, scalar: 0.7 }), 180);
}

export function Revelado({
  dia,
  modo,
  obligarOrden,
  conDestellos,
  especial,
  vistaPrevia = false,
  base = "",
  reto,
  rotulo,
  children,
}: {
  /** Lo que se enseña en la animación en vez del número (la puerta secreta). */
  rotulo?: string;
  /** Puerta sorpresa sin superar: se enseña el reto y el servidor no ha mandado el contenido. */
  reto?: RetoPublico;
  vistaPrevia?: boolean;
  base?: string;
  dia: number;
  modo: Modo;
  obligarOrden: boolean;
  conDestellos: boolean;
  especial: boolean;
  children: React.ReactNode;
}) {
  const [fase, setFase] = useState<Fase>("comprobando");
  const [pendiente, setPendiente] = useState<number | null>(null);
  const [lento, setLento] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const fiesta = useRef(false);
  const traselTelon = useRef(false);

  useEffect(() => {
    if (vistaPrevia) return setFase(reto ? "reto" : modo === "nada" ? "contenido" : "revelando");
    const vistas = leerVistas(base);
    if (vistas.includes(dia)) {
      if (!base) avisarVisita(dia);
      return setFase("cargando");
    }
    if (obligarOrden) {
      for (let d = 1; d < dia; d++) {
        if (!vistas.includes(d)) {
          setPendiente(d);
          return setFase("orden");
        }
      }
    }
    if (reto) return setFase("reto");
    if (modo === "nada") {
      // Primera vez sin animación (o justo después de superar el reto): también hay estrellas.
      fiesta.current = conDestellos || especial;
      marcarVista(dia, base);
      if (!base) apuntarApertura(dia).catch(() => {});
      return setFase("cargando");
    }
    setFase("revelando");
  }, [dia, modo, obligarOrden, vistaPrevia, base, reto, conDestellos, especial]);

  // Antes de enseñar el contenido, las fotos tienen que estar ya cargadas: así no hay tirones.
  useEffect(() => {
    if (fase !== "cargando") return;
    let vivo = true;
    const aviso = setTimeout(() => vivo && setLento(true), 500);
    imagenesListas(caja.current).then(() => {
      if (!vivo) return;
      clearTimeout(aviso);
      setLento(false);
      setFase("contenido");
      if (fiesta.current) setTimeout(() => destellos(especial), 50);
    });
    return () => {
      vivo = false;
      clearTimeout(aviso);
    };
  }, [fase, especial]);

  const terminar = useCallback(() => {
    if (!vistaPrevia) {
      marcarVista(dia, base);
      if (!base) apuntarApertura(dia).catch(() => {});
    }
    fiesta.current = conDestellos || especial;
    traselTelon.current = modo === "telon";
    setFase("cargando");
  }, [dia, conDestellos, especial, vistaPrevia, base, modo]);

  if (fase === "orden" && pendiente) {
    return (
      <main className="pagina-cerrada">
        <div className="candado" aria-hidden>
          🙈
        </div>
        <h1>¡Sin hacer trampas!</h1>
        <p>Antes tienes que abrir la puerta {pendiente}.</p>
        <Link href={`${base}/puerta/${pendiente}`} className="boton">
          Ir a la puerta {pendiente}
        </Link>
        <Link href={base || "/"} className="boton-volver">
          ← Volver al calendario
        </Link>
      </main>
    );
  }

  if (fase === "reto" && reto) {
    return (
      <div className="revelado revelado-reto">
        <RetoPuerta
          dia={dia}
          reto={reto}
          donde={vistaPrevia ? "prueba" : base ? "demo" : "real"}
          rotulo={rotulo}
          // En la vista previa no se recarga la página: el contenido ya está aquí y se enseña al momento.
          onSuperado={
            vistaPrevia
              ? () => {
                  fiesta.current = conDestellos || especial;
                  setFase("cargando");
                }
              : undefined
          }
        />
      </div>
    );
  }

  return (
    <>
      <div
        ref={caja}
        className={
          fase === "contenido"
            ? "revelado-contenido"
            : modo === "telon" && (fase === "revelando" || (fase === "cargando" && traselTelon.current))
              ? "revelado-debajo"
              : "revelado-oculto"
        }
        aria-hidden={fase !== "contenido"}
      >
        {fase === "contenido" || fase === "revelando" || fase === "cargando" ? children : null}
      </div>
      {fase === "cargando" && lento && <p className="revelado-esperando">Un momento…</p>}
      {fase === "revelando" && (
        <div className={`revelado revelado-${modo}`}>
          {modo === "regalo" && <Regalo dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "rasca" && <Rasca dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "sobre" && <SobrePuerta dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "hielo" && <Hielo dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "telon" && <Telon dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "bola" && <BolaNieve dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "vaho" && <Vaho dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "calcetin" && <Calcetin dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "galleta" && <Galleta dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "pergamino" && <Pergamino dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "puzle" && <Puzle dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "copo" && <Copo dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "llave" && <Llave dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "cascanueces" && <Cascanueces dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "velas" && <Velas dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "muneco" && <Muneco dia={rotulo ?? dia} onFin={terminar} />}
          {modo === "estrella" && <Estrella dia={rotulo ?? dia} onFin={terminar} />}
        </div>
      )}
    </>
  );
}

/* ---------- Regalo: tocas el lazo y la tapa sale volando ---------- */
function Regalo({ dia, onFin }: { dia: number | string; onFin: () => void }) {
  const [paso, setPaso] = useState(0);
  const tocar = () => {
    if (paso === 0) {
      setPaso(1);
      setTimeout(() => setPaso(2), 450);
      setTimeout(onFin, 1300);
    }
  };
  return (
    <>
      <p className="revelado-pista">{paso === 0 ? "Tira del lazo" : " "}</p>
      <button className={`regalo paso-${paso}`} onClick={tocar} aria-label="Abrir el regalo">
        <span className="regalo-caja" />
        <span className="regalo-cinta-v" />
        <span className="regalo-tapa">
          <span className="regalo-cinta-t" />
        </span>
        <span className="regalo-lazo">
          <span className="lazo-izq" />
          <span className="lazo-der" />
          <span className="lazo-nudo" />
        </span>
        <span className="regalo-num">{dia}</span>
        <span className="regalo-luz" />
      </button>
    </>
  );
}

/* ---------- Rasca y gana ---------- */
function Rasca({ dia, onFin }: { dia: number | string; onFin: () => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const [hecho, setHecho] = useState(false);
  const pintando = useRef(false);
  const ultimo = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const c = lienzo.current!;
    const r = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    c.width = r.width * dpr;
    c.height = r.height * dpr;
    const ctx = c.getContext("2d")!;
    ctx.scale(dpr, dpr);
    const g = ctx.createLinearGradient(0, 0, r.width, r.height);
    g.addColorStop(0, "#d9b865");
    g.addColorStop(0.5, "#f3e3a8");
    g.addColorStop(1, "#b88e3c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, r.width, r.height);
    // brillitos
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`;
      ctx.fillRect(Math.random() * r.width, Math.random() * r.height, 1.5, 1.5);
    }
    ctx.fillStyle = "rgba(91,21,32,0.75)";
    ctx.font = "800 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✦ Rasca aquí ✦", r.width / 2, r.height / 2 + 8);
  }, []);

  const rascar = (e: React.PointerEvent) => {
    if (!pintando.current || hecho) return;
    const c = lienzo.current!;
    const r = c.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const ctx = c.getContext("2d")!;
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = 42;
    ctx.lineCap = "round";
    ctx.beginPath();
    const u = ultimo.current ?? { x, y };
    ctx.moveTo(u.x, u.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ultimo.current = { x, y };
  };

  const comprobar = () => {
    pintando.current = false;
    ultimo.current = null;
    if (hecho) return;
    const c = lienzo.current!;
    const datos = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let vacios = 0;
    for (let i = 3; i < datos.length; i += 4 * 16) if (datos[i] === 0) vacios++;
    if (vacios / (datos.length / (4 * 16)) > 0.5) {
      setHecho(true);
      setTimeout(onFin, 700);
    }
  };

  return (
    <>
      <p className="revelado-pista">Rasca con el dedo</p>
      <div className={`rasca ${hecho ? "rasca-hecho" : ""}`}>
        <div className="rasca-premio">
          <span className="rasca-dia">Puerta {dia}</span>
          <span className="rasca-texto">¡Premio!</span>
        </div>
        <canvas
          ref={lienzo}
          className="rasca-lienzo"
          onPointerDown={(e) => {
            pintando.current = true;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            rascar(e);
          }}
          onPointerMove={rascar}
          onPointerUp={comprobar}
          onPointerCancel={comprobar}
        />
      </div>
    </>
  );
}

/* ---------- Sobre con sello de lacre ---------- */
function SobrePuerta({ dia, onFin }: { dia: number | string; onFin: () => void }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <p className="revelado-pista">{abierto ? " " : "Rompe el sello"}</p>
      <button
        className={`sobre sobre-revelado ${abierto ? "abierto" : ""}`}
        onClick={() => {
          if (abierto) return;
          setAbierto(true);
          setTimeout(onFin, 1500);
        }}
        aria-label="Abrir el sobre"
      >
        <span className="sobre-fondo" />
        <span className="sobre-carta">
          <span className="sobre-para">Puerta</span>
          <span className="sobre-nombre">{dia}</span>
        </span>
        <span className="sobre-frente" />
        <span className="sobre-solapa" />
        <span className="sobre-sello" aria-hidden>
          ❤
        </span>
      </button>
    </>
  );
}

/* ---------- Bloque de hielo: toques hasta que se rompe ---------- */
const GRIETAS = ["M50 50 L38 20 M50 50 L72 30", "M50 50 L20 58 M50 50 L64 80 M38 20 L30 6", "M50 50 L88 56 M50 50 L40 92 M72 30 L86 12 M20 58 L6 50"];
function Hielo({ dia, onFin }: { dia: number | string; onFin: () => void }) {
  const [golpes, setGolpes] = useState(0);
  const roto = golpes > GRIETAS.length;
  const tocar = () => {
    if (roto) return;
    const n = golpes + 1;
    setGolpes(n);
    if (navigator.vibrate) navigator.vibrate(n > GRIETAS.length ? 60 : 20);
    if (n > GRIETAS.length) setTimeout(onFin, 900);
  };
  return (
    <>
      <p className="revelado-pista">{roto ? " " : `Rompe el hielo (${GRIETAS.length + 1 - golpes})`}</p>
      <button className={`hielo golpe-${golpes} ${roto ? "roto" : ""}`} onClick={tocar} aria-label="Golpear el hielo">
        <span className="hielo-num">{dia}</span>
        <svg viewBox="0 0 100 100" className="hielo-grietas" aria-hidden>
          {GRIETAS.slice(0, golpes).map((d, i) => (
            <path key={i} d={d} />
          ))}
        </svg>
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className={`hielo-trozo t${i}`} />
        ))}
      </button>
    </>
  );
}

/* ---------- Telón de teatro ---------- */
function Telon({ dia, onFin }: { dia: number | string; onFin: () => void }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <button
      className={`telon ${abierto ? "abierto" : ""}`}
      onClick={() => {
        if (abierto) return;
        setAbierto(true);
        setTimeout(onFin, 1400);
      }}
      aria-label="Abrir el telón"
    >
      <span className="telon-izq" />
      <span className="telon-der" />
      <span className="telon-cenefa" />
      <span className="telon-cartel">
        <span className="telon-hoy">Hoy en cartel</span>
        <span className="telon-dia">Puerta {dia}</span>
        <span className="telon-tira">Toca para abrir el telón</span>
      </span>
    </button>
  );
}
