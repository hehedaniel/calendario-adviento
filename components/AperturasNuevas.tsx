"use client";

import { useEffect, useRef, useState } from "react";

type Props = { dia: number | string; onFin: () => void };

/** Números "aleatorios" fijos por índice, para que cada copo o miga tenga su sitio. */
const azar = (i: number, s = 1) => {
  const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const vibrar = (ms: number) => {
  try {
    navigator.vibrate?.(ms);
  } catch {}
};

/* ---------- Bola de nieve: se agita y, cuando la nieve se posa, se abre ---------- */
export function BolaNieve({ dia, onFin }: Props) {
  const [fase, setFase] = useState<"quieta" | "agitada" | "posada">("quieta");
  const agitar = () => {
    if (fase !== "quieta") return;
    vibrar(40);
    setFase("agitada");
    setTimeout(() => setFase("posada"), 2600);
    setTimeout(onFin, 3400);
  };
  return (
    <>
      <p className="revelado-pista">{fase === "quieta" ? "Agita la bola" : fase === "agitada" ? "Espera a que se pose la nieve…" : " "}</p>
      <button className={`bola ${fase}`} onClick={agitar} aria-label="Agitar la bola de nieve">
        <span className="bola-cristal">
          <span className="bola-escena">
            <span className="bola-arbol" />
            <span className="bola-num">{dia}</span>
          </span>
          {Array.from({ length: 34 }, (_, i) => (
            <span
              key={i}
              className="bola-copo"
              style={
                {
                  left: `${8 + azar(i) * 84}%`,
                  "--alto": `${-30 - azar(i, 2) * 120}px`,
                  "--lado": `${(azar(i, 3) - 0.5) * 80}px`,
                  "--retraso": `${azar(i, 4) * 0.5}s`,
                  "--dur": `${1.8 + azar(i, 5) * 0.8}s`,
                  "--tam": `${3 + azar(i, 6) * 4}px`,
                } as React.CSSProperties
              }
            />
          ))}
          <span className="bola-brillo" />
        </span>
        <span className="bola-base">
          <span className="bola-placa">Puerta {dia}</span>
        </span>
      </button>
    </>
  );
}

/* ---------- Vaho en el cristal: se limpia con el dedo ---------- */
export function Vaho({ dia, onFin }: Props) {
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
    const g = ctx.createLinearGradient(0, 0, 0, r.height);
    g.addColorStop(0, "rgba(232,238,244,0.94)");
    g.addColorStop(1, "rgba(214,224,234,0.97)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, r.width, r.height);
    // gotitas de condensación
    for (let i = 0; i < 140; i++) {
      const x = azar(i, 7) * r.width;
      const y = azar(i, 8) * r.height;
      const rad = 0.8 + azar(i, 9) * 2.2;
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(150,170,190,0.25)";
      ctx.beginPath();
      ctx.arc(x + rad * 0.3, y + rad * 0.4, rad * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(120,140,160,0.45)";
    ctx.font = "italic 600 18px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("limpia el cristal ♡", r.width / 2, r.height / 2 + 6);
  }, []);

  const limpiar = (e: React.PointerEvent) => {
    if (!pintando.current || hecho) return;
    const c = lienzo.current!;
    const r = c.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const ctx = c.getContext("2d")!;
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = 46;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 14;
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
    let limpios = 0;
    for (let i = 3; i < datos.length; i += 4 * 16) if (datos[i] < 60) limpios++;
    if (limpios / (datos.length / (4 * 16)) > 0.45) {
      setHecho(true);
      vibrar(30);
      setTimeout(onFin, 900);
    }
  };

  return (
    <>
      <p className="revelado-pista">Pasa el dedo por la ventana</p>
      <div className={`vaho ${hecho ? "vaho-hecho" : ""}`}>
        <div className="vaho-fuera">
          <span className="vaho-luna" />
          <span className="vaho-casa" />
          <span className="vaho-texto">
            <small>Puerta</small>
            {dia}
          </span>
        </div>
        <canvas
          ref={lienzo}
          className="vaho-lienzo"
          onPointerDown={(e) => {
            pintando.current = true;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            limpiar(e);
          }}
          onPointerMove={limpiar}
          onPointerUp={comprobar}
          onPointerCancel={comprobar}
        />
        <span className="vaho-marco" />
      </div>
    </>
  );
}

/* ---------- Calcetín de chimenea: se tira de él y cae la sorpresa ---------- */
export function Calcetin({ dia, onFin }: Props) {
  const [tiron, setTiron] = useState(0);
  const [caido, setCaido] = useState(false);
  const inicio = useRef<number | null>(null);

  const soltar = (dy: number) => {
    inicio.current = null;
    if (caido) return;
    if (dy > 55 || dy < 6) {
      setCaido(true);
      setTiron(0);
      vibrar(40);
      setTimeout(onFin, 1600);
    } else setTiron(0);
  };

  return (
    <>
      <p className="revelado-pista">{caido ? " " : "Tira del calcetín hacia abajo"}</p>
      <div className={`calcetin-escena ${caido ? "caido" : ""}`}>
        <span className="calcetin-repisa" />
        <button
          className="calcetin"
          style={{ transform: `translateY(${tiron}px) rotate(${tiron / 12}deg)` }}
          aria-label="Tirar del calcetín"
          onPointerDown={(e) => {
            if (caido) return;
            inicio.current = e.clientY;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (inicio.current === null) return;
            setTiron(Math.max(0, Math.min(90, e.clientY - inicio.current)));
          }}
          onPointerUp={(e) => soltar(inicio.current === null ? 0 : e.clientY - inicio.current)}
          onPointerCancel={() => soltar(0)}
        >
          <span className="calcetin-cuerda" />
          <svg viewBox="0 0 120 170" className="calcetin-dibujo" aria-hidden>
            <path d="M28 30 L28 112 Q28 152 66 152 L98 152 Q116 152 116 134 Q116 116 96 112 L76 106 L76 30 Z" className="calcetin-tela" />
            <path d="M28 64 L76 64 M28 88 L76 88" className="calcetin-rayas" />
            <path d="M90 112 Q116 116 116 134 Q116 152 98 152 L86 152 Q98 140 90 112 Z" className="calcetin-punta" />
            <rect x="20" y="10" width="64" height="26" rx="10" className="calcetin-borde" />
          </svg>
          <span className="calcetin-num">{dia}</span>
        </button>
        <span className="calcetin-regalo" aria-hidden>
          <span className="calcetin-regalo-lazo" />
        </span>
      </div>
    </>
  );
}

/* ---------- Galleta de jengibre: se come a mordiscos ---------- */
const MORDISCOS = [
  { cx: 104, cy: 30, r: 22 },
  { cx: 16, cy: 96, r: 22 },
  { cx: 126, cy: 104, r: 22 },
  { cx: 44, cy: 176, r: 24 },
];
export function Galleta({ dia, onFin }: Props) {
  const [n, setN] = useState(0);
  const total = MORDISCOS.length;
  const rota = n >= total;
  const morder = () => {
    if (rota) return;
    const sig = n + 1;
    setN(sig);
    vibrar(sig >= total ? 60 : 20);
    if (sig >= total) setTimeout(onFin, 1100);
  };
  return (
    <>
      <p className="revelado-pista">{rota ? "¡Ñam!" : `Dale mordiscos (${total - n})`}</p>
      <button className={`galleta mordisco-${n} ${rota ? "rota" : ""}`} onClick={morder} aria-label="Morder la galleta">
        <svg viewBox="0 0 140 200" className="galleta-dibujo" aria-hidden>
          <defs>
            <mask id="mordiscos">
              <rect width="140" height="200" fill="#fff" />
              {MORDISCOS.slice(0, n).map((m, i) => (
                <g key={i} fill="#000">
                  <circle cx={m.cx} cy={m.cy} r={m.r} />
                  <circle cx={m.cx - m.r * 0.7} cy={m.cy + m.r * 0.5} r={m.r * 0.55} />
                  <circle cx={m.cx + m.r * 0.6} cy={m.cy - m.r * 0.6} r={m.r * 0.5} />
                </g>
              ))}
            </mask>
          </defs>
          <g mask="url(#mordiscos)">
            <g className="galleta-masa">
              <circle cx="70" cy="38" r="28" />
              <rect x="40" y="58" width="60" height="78" rx="22" />
              <rect x="6" y="72" width="128" height="30" rx="15" />
              <rect x="38" y="118" width="28" height="74" rx="14" transform="rotate(10 52 118)" />
              <rect x="74" y="118" width="28" height="74" rx="14" transform="rotate(-10 88 118)" />
            </g>
            <g className="galleta-glaseado">
              <circle cx="60" cy="34" r="3.5" />
              <circle cx="80" cy="34" r="3.5" />
              <path d="M58 46 Q70 56 82 46" />
              <path d="M14 80 Q20 87 14 94 M126 80 Q120 87 126 94" />
              <path d="M44 176 Q52 182 60 176 M80 176 Q88 182 96 176" />
            </g>
            <circle cx="70" cy="74" r="4" className="galleta-boton" />
            <circle cx="70" cy="118" r="4" className="galleta-boton" />
          </g>
        </svg>
        <span className="galleta-num">{dia}</span>
        {Array.from({ length: n * 5 }, (_, i) => (
          <span
            key={i}
            className="galleta-miga"
            style={
              {
                left: `${MORDISCOS[Math.floor(i / 5)].cx / 1.4}%`,
                top: `${MORDISCOS[Math.floor(i / 5)].cy / 2}%`,
                "--x": `${(azar(i, 11) - 0.5) * 120}px`,
                "--y": `${60 + azar(i, 12) * 90}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </button>
    </>
  );
}

/* ---------- Pergamino: se quita el lazo y se desenrolla ---------- */
export function Pergamino({ dia, onFin }: Props) {
  const [fase, setFase] = useState<"atado" | "suelto" | "abierto">("atado");
  const tocar = () => {
    if (fase !== "atado") return;
    setFase("suelto");
    vibrar(20);
    setTimeout(() => setFase("abierto"), 600);
    setTimeout(onFin, 2300);
  };
  return (
    <>
      <p className="revelado-pista">{fase === "atado" ? "Desata el lazo" : " "}</p>
      <button className={`pergamino ${fase}`} onClick={tocar} aria-label="Abrir el pergamino">
        <span className="pergamino-rollo arriba" />
        <span className="pergamino-papel">
          <span className="pergamino-texto">
            <span className="pergamino-se">Se hace saber que hoy es el día</span>
            <span className="pergamino-dia">{dia}</span>
            <span className="pergamino-firma">y hay sorpresa ✦</span>
          </span>
        </span>
        <span className="pergamino-rollo abajo" />
        <span className="pergamino-lazo">
          <span className="pergamino-lazo-izq" />
          <span className="pergamino-lazo-der" />
        </span>
      </button>
    </>
  );
}

/* ---------- Puzle de 4 piezas: se encaja cada una tocándola ---------- */
const PIEZAS = [
  // Desordenadas en una bandeja debajo del hueco, más pequeñas y un poco giradas.
  { x: 93, y: 233, r: -8 },
  { x: -176, y: 233, r: 7 },
  { x: 173, y: 123, r: 6 },
  { x: -96, y: 123, r: -7 },
];
export function Puzle({ dia, onFin }: Props) {
  const [puestas, setPuestas] = useState<number[]>([]);
  const completo = puestas.length === PIEZAS.length;
  const poner = (i: number) => {
    if (puestas.includes(i) || completo) return;
    const nuevas = [...puestas, i];
    setPuestas(nuevas);
    vibrar(15);
    if (nuevas.length === PIEZAS.length) setTimeout(onFin, 1300);
  };
  return (
    <>
      <p className="revelado-pista">{completo ? " " : `Toca las piezas para encajarlas (${PIEZAS.length - puestas.length})`}</p>
      <div className={`puzle ${completo ? "completo" : ""}`}>
        <span className="puzle-hueco" />
        {PIEZAS.map((p, i) => {
          const puesta = puestas.includes(i);
          return (
            <button
              key={i}
              className={`puzle-pieza p${i} ${puesta ? "puesta" : ""}`}
              style={{ transform: puesta ? "none" : `translate(${p.x}px, ${p.y}px) rotate(${p.r}deg) scale(0.7)` }}
              onClick={() => poner(i)}
              aria-label={`Pieza ${i + 1}`}
            >
              <span className="puzle-lamina">
                <span className="puzle-estrella">★</span>
                <span className="puzle-num">{dia}</span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

/* ---------- Copo de nieve: se derrite dejando el dedo encima ---------- */
export function Copo({ dia, onFin }: Props) {
  const [calor, setCalor] = useState(0);
  const apretando = useRef(false);
  const fin = useRef(false);
  const marco = useRef<number>(0);

  useEffect(() => () => cancelAnimationFrame(marco.current), []);

  const bucle = (antes: number) => {
    marco.current = requestAnimationFrame((ahora) => {
      if (!apretando.current || fin.current) return;
      setCalor((c) => {
        const n = Math.min(1, c + (ahora - antes) / 1800);
        if (n >= 1 && !fin.current) {
          fin.current = true;
          vibrar(40);
          setTimeout(onFin, 900);
        }
        return n;
      });
      bucle(ahora);
    });
  };

  const empezar = (e: React.PointerEvent) => {
    if (fin.current) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    apretando.current = true;
    setCalor((c) => Math.min(1, c + 0.06));
    bucle(performance.now());
  };
  const parar = () => {
    apretando.current = false;
  };

  return (
    <>
      <p className="revelado-pista">{calor >= 1 ? " " : calor > 0 ? "¡Sigue! Se está derritiendo…" : "Deja el dedo encima para derretirlo"}</p>
      <div className={`copo-escena ${calor >= 1 ? "derretido" : calor > 0 ? "derritiendo" : ""}`} style={{ "--calor": calor } as React.CSSProperties}>
        <span className="copo-num">{dia}</span>
        <button className="copo" onPointerDown={empezar} onPointerUp={parar} onPointerCancel={parar} onPointerLeave={parar} aria-label="Derretir el copo">
          <svg viewBox="-50 -50 100 100" aria-hidden>
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <path d="M0 0 L0 -44 M0 -16 L-9 -25 M0 -16 L9 -25 M0 -30 L-7 -37 M0 -30 L7 -37" />
              </g>
            ))}
            <circle r="6" />
          </svg>
        </button>
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="copo-gota" style={{ left: `${30 + i * 8}%`, animationDelay: `${azar(i, 13) * 1.2}s` }} />
        ))}
        <span className="copo-charco" />
      </div>
    </>
  );
}

/* ---------- Llave dorada: se arrastra hasta la cerradura ---------- */
export function Llave({ dia, onFin }: Props) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dentro, setDentro] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const origen = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const cerradura = useRef<HTMLSpanElement>(null);
  const llave = useRef<HTMLButtonElement>(null);
  const movido = useRef(false);

  const encajar = () => {
    const c = cerradura.current!.getBoundingClientRect();
    const k = llave.current!.getBoundingClientRect();
    setPos((p) => ({ x: p.x + (c.left + c.width / 2) - (k.left + k.width / 2), y: p.y + (c.top + c.height / 2) - (k.top + 14) }));
    setDentro(true);
    vibrar(40);
    setTimeout(onFin, 1900);
  };

  const cerca = () => {
    const c = cerradura.current!.getBoundingClientRect();
    const k = llave.current!.getBoundingClientRect();
    return Math.hypot(c.left + c.width / 2 - (k.left + k.width / 2), c.top + c.height / 2 - (k.top + 14)) < 60;
  };

  return (
    <>
      <p className="revelado-pista">{dentro ? " " : "Lleva la llave a la cerradura"}</p>
      <div className={`llave-escena ${dentro ? "dentro" : ""}`}>
        <div className="llave-puerta">
          <span className="llave-num">{dia}</span>
          <span className="llave-placa">
            <span className="llave-ojo" ref={cerradura} />
          </span>
        </div>
        <button
          ref={llave}
          className={`llave ${arrastrando ? "arrastrando" : ""}`}
          style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
          aria-label="Llave dorada"
          onPointerDown={(e) => {
            if (dentro) return;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            origen.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
            movido.current = false;
            setArrastrando(true);
          }}
          onPointerMove={(e) => {
            const o = origen.current;
            if (!o) return;
            if (Math.abs(e.clientX - o.x) + Math.abs(e.clientY - o.y) > 6) movido.current = true;
            setPos({ x: o.px + e.clientX - o.x, y: o.py + e.clientY - o.y });
          }}
          onPointerUp={() => {
            origen.current = null;
            setArrastrando(false);
            if (dentro) return;
            // Un toque sin arrastrar también vale: la llave vuela sola a la cerradura.
            if (!movido.current || cerca()) encajar();
            else setPos({ x: 0, y: 0 });
          }}
          onPointerCancel={() => {
            origen.current = null;
            setArrastrando(false);
            if (!dentro) setPos({ x: 0, y: 0 });
          }}
        >
          <svg viewBox="0 0 40 110" aria-hidden>
            <path d="M20 14 L20 96 M20 74 L30 74 M20 86 L28 86" />
            <circle cx="20" cy="14" r="11" />
          </svg>
        </button>
      </div>
    </>
  );
}

/* ---------- Cascanueces: rompe la nuez al tocar ---------- */
export function Cascanueces({ dia, onFin }: Props) {
  const [golpes, setGolpes] = useState(0);
  const rota = golpes >= 2;
  const tocar = () => {
    if (rota) return;
    const n = golpes + 1;
    setGolpes(n);
    vibrar(n >= 2 ? 70 : 25);
    if (n >= 2) setTimeout(onFin, 1500);
  };
  return (
    <>
      <p className="revelado-pista">{rota ? "¡Crac!" : golpes === 1 ? "¡Otra vez, más fuerte!" : "Toca para cascar la nuez"}</p>
      <button className={`cascanueces golpe-${golpes} ${rota ? "rota" : ""}`} onClick={tocar} aria-label="Cascar la nuez">
        <svg viewBox="0 0 120 230" className="cn-figura" aria-hidden>
          <rect x="30" y="4" width="60" height="58" rx="6" className="cn-gorro" />
          <rect x="26" y="52" width="68" height="10" rx="3" className="cn-oro" />
          <circle cx="60" cy="30" r="6" className="cn-oro" />
          <rect x="34" y="62" width="52" height="44" rx="6" className="cn-cara" />
          <circle cx="48" cy="78" r="3.2" className="cn-ojo" />
          <circle cx="72" cy="78" r="3.2" className="cn-ojo" />
          <circle cx="42" cy="90" r="4" className="cn-mejilla" />
          <circle cx="78" cy="90" r="4" className="cn-mejilla" />
          <path d="M44 96 Q52 90 60 96 Q68 90 76 96" className="cn-bigote" />
          <rect x="28" y="128" width="64" height="62" rx="8" className="cn-traje" />
          <rect x="28" y="168" width="64" height="9" className="cn-cinto" />
          <circle cx="60" cy="140" r="3" className="cn-oro" />
          <circle cx="60" cy="154" r="3" className="cn-oro" />
          <rect x="34" y="190" width="22" height="30" rx="4" className="cn-pierna" />
          <rect x="64" y="190" width="22" height="30" rx="4" className="cn-pierna" />
          <rect x="20" y="218" width="80" height="10" rx="4" className="cn-oro" />
        </svg>
        <span className="cn-mandibula" />
        <span className="cn-nuez">
          <span className="cn-nuez-izq" />
          <span className="cn-nuez-der" />
          <span className="cn-nuez-num">{dia}</span>
        </span>
      </button>
    </>
  );
}

/* ---------- Corona de adviento: se encienden las cuatro velas una a una ---------- */
export function Velas({ dia, onFin }: Props) {
  const [encendidas, setEncendidas] = useState<boolean[]>([false, false, false, false]);
  const hecho = encendidas.every(Boolean);
  const encender = (i: number) => {
    if (encendidas[i] || hecho) return;
    vibrar(20);
    const n = encendidas.map((v, j) => v || j === i);
    setEncendidas(n);
    if (n.every(Boolean)) setTimeout(onFin, 1400);
  };
  const quedan = encendidas.filter((v) => !v).length;
  return (
    <>
      <p className="revelado-pista">{hecho ? " " : quedan === 4 ? "Enciende las cuatro velas" : `Quedan ${quedan}…`}</p>
      <div className={`velas-escena ${hecho ? "hecho" : ""}`}>
        <span className="velas-num">{dia}</span>
        <div className="velas-fila">
          {encendidas.map((on, i) => (
            <button key={i} className={`vela vela-${i} ${on ? "encendida" : ""}`} onClick={() => encender(i)} aria-label={`Encender la vela ${i + 1}`}>
              <span className="vela-llama" />
              <span className="vela-mecha" />
              <span className="vela-cera" />
            </button>
          ))}
        </div>
        <span className="velas-corona" aria-hidden>
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className="velas-hoja" style={{ left: `${i * 7.2}%`, transform: `rotate(${(azar(i, 21) - 0.5) * 60}deg)` }} />
          ))}
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className="velas-baya" style={{ left: `${10 + i * 19}%` }} />
          ))}
        </span>
      </div>
    </>
  );
}

/* ---------- Muñeco de nieve: cada toque añade una parte ---------- */
export function Muneco({ dia, onFin }: Props) {
  const [partes, setPartes] = useState(0);
  const TOTAL = 4;
  const tocar = () => {
    if (partes >= TOTAL) return;
    vibrar(25);
    const n = partes + 1;
    setPartes(n);
    if (n === TOTAL) setTimeout(onFin, 1700);
  };
  const pistas = ["Toca para hacer un muñeco de nieve", "¡Otra bola!", "Ahora la cabeza", "Le falta algo…"];
  return (
    <>
      <p className="revelado-pista">{partes >= TOTAL ? " " : pistas[partes]}</p>
      <button className={`muneco-escena p${partes}`} onClick={tocar} aria-label="Hacer el muñeco de nieve">
        <span className="muneco-suelo" />
        <span className="muneco-bola muneco-base" />
        <span className="muneco-bola muneco-cuerpo">
          <span className="muneco-boton" />
          <span className="muneco-boton" />
        </span>
        <span className="muneco-bola muneco-cabeza">
          <span className="muneco-ojo" />
          <span className="muneco-ojo" />
          <span className="muneco-nariz" />
        </span>
        <span className="muneco-gorro" />
        <span className="muneco-bufanda" />
        <span className="muneco-cartel">{dia}</span>
      </button>
    </>
  );
}

/* ---------- La estrella del árbol: hay que subirla hasta la punta ---------- */
export function Estrella({ dia, onFin }: Props) {
  const escena = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [puesta, setPuesta] = useState(false);
  const toques = useRef(0);

  const ponerla = () => {
    setPuesta(true);
    setPos(null);
    vibrar(40);
    setTimeout(onFin, 1600);
  };

  const mover = (e: React.PointerEvent) => {
    if (pos === null || puesta) return;
    const r = escena.current!.getBoundingClientRect();
    setPos({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  const soltar = (e: React.PointerEvent) => {
    if (puesta) return;
    const r = escena.current!.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    // La punta del árbol está arriba en el centro.
    if (Math.hypot(x - r.width / 2, y - 34) < 60) return ponerla();
    setPos(null);
    // Si solo la toca sin arrastrar, a la tercera sube sola.
    if (++toques.current >= 3) ponerla();
  };

  return (
    <>
      <p className="revelado-pista">{puesta ? " " : "Sube la estrella a lo alto del árbol"}</p>
      <div ref={escena} className={`estrella-escena ${puesta ? "puesta" : ""}`} onPointerMove={mover}>
        <span className="estrella-hueco" />
        <span className="estrella-arbol">
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              className="estrella-bombilla"
              style={{ left: `${22 + azar(i, 31) * 56}%`, top: `${22 + (i / 12) * 64}%`, animationDelay: `${azar(i, 32) * 1.5}s` }}
            />
          ))}
        </span>
        <span className="estrella-tronco" />
        <span className="estrella-num">{dia}</span>
        <button
          className="estrella"
          style={pos ? { left: pos.x, top: pos.y, transition: "none" } : undefined}
          aria-label="Poner la estrella en el árbol"
          onPointerDown={(e) => {
            if (puesta) return;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            const r = escena.current!.getBoundingClientRect();
            setPos({ x: e.clientX - r.left, y: e.clientY - r.top });
          }}
          onPointerMove={mover}
          onPointerUp={soltar}
          onPointerCancel={() => setPos(null)}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && ponerla()}
        >
          ★
        </button>
      </div>
    </>
  );
}
