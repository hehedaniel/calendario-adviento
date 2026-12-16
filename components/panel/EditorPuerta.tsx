"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { uploadPresigned } from "@vercel/blob/client";
import { borrarArchivoAccion, guardarPuertaAccion, intercambiarAccion } from "@/app/config/acciones";
import { nombreSeguro, rutaNube } from "@/lib/nombres";
import { nombreValido } from "@/lib/tipos-medio";
import { DIA_SECRETO } from "@/lib/secreta-dia";
import { aperturaDe } from "@/lib/ajustes";
import { NOMBRES_TEMA } from "../SelectorTema";
import { APERTURAS, PEGATINAS, TEMAS, pegatinaDe, type Apertura, type Bloque, type Puerta, type Reto } from "@/lib/tipos";

interface Archivo {
  nombre: string;
  tipo: "imagen" | "audio" | "video";
  bytes: number;
  origen: "repo" | "nube";
}

/** Carga la foto como <img>: así el navegador ya la gira según la orientación de la cámara (EXIF). */
function cargarImagen(f: File): Promise<HTMLImageElement> {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      ok(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      mal(new Error("No se pudo leer la foto"));
    };
    img.src = url;
  });
}

/**
 * Reduce la foto en el propio móvil (máx. 1600 px) antes de subirla, sin deformarla.
 * Antes se usaba createImageBitmap, pero en algunos móviles (sobre todo iPhone) giraba la foto
 * y no el tamaño, y salía estirada (caras ovaladas). naturalWidth/naturalHeight ya vienen girados.
 */
async function reducirFoto(f: File): Promise<{ datos: Blob; ext: string }> {
  const img = await cargarImagen(f);
  const ancho = img.naturalWidth;
  const alto = img.naturalHeight;
  const escala = Math.min(1, 1600 / Math.max(ancho, alto));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(ancho * escala);
  lienzo.height = Math.round(alto * escala);
  lienzo.getContext("2d")!.drawImage(img, 0, 0, lienzo.width, lienzo.height);
  const aBlob = (tipo: string) => new Promise<Blob | null>((ok) => lienzo.toBlob(ok, tipo, 0.82));
  const webp = await aBlob("image/webp");
  if (webp && webp.type === "image/webp") return { datos: webp, ext: ".webp" };
  const jpg = await aBlob("image/jpeg"); // Safari no sabe generar webp
  if (!jpg) throw new Error("No se pudo procesar la foto");
  return { datos: jpg, ext: ".jpg" };
}

const NOMBRES_APERTURA: Record<Apertura, string> = {
  auto: "Automática (va rotando)",
  regalo: "🎁 Regalo con lazo",
  rasca: "🪙 Rasca y gana",
  sobre: "✉️ Sobre con lacre",
  hielo: "🧊 Romper el hielo",
  telon: "🎭 Telón de teatro",
  bola: "🔮 Bola de nieve",
  vaho: "🪟 Vaho en el cristal",
  calcetin: "🧦 Calcetín de chimenea",
  galleta: "🍪 Galleta de jengibre",
  pergamino: "📜 Pergamino",
  puzle: "🧩 Puzle de 4 piezas",
  copo: "❄️ Copo que se derrite",
  llave: "🗝️ Llave dorada",
  cascanueces: "🥜 Cascanueces",
  velas: "🕯️ Corona de adviento",
  muneco: "⛄ Muñeco de nieve",
  estrella: "⭐ Estrella del árbol",
  nada: "Sin animación",
};

function textoUsos(a: string, otras: AperturaOtra[]): string {
  const usos = otras.filter((o) => o.apertura === a);
  if (!usos.length) return "sin usar";
  const vistas = usos.filter((o) => o.vista).length;
  return `×${usos.length}${vistas ? ` (${vistas === usos.length ? (vistas === 1 ? "ya vista" : "todas ya vistas") : `${vistas} ya vista${vistas === 1 ? "" : "s"}`})` : " (aún no la ha visto)"}`;
}

/** Debajo del selector: en qué otras puertas sale la elegida y cuáles no ha visto nunca. */
function UsoAperturas({ elegida, otras }: { elegida: string; otras: AperturaOtra[] }) {
  if (!otras.length) return null;
  const conEsta = otras.filter((o) => o.apertura === elegida).map((o) => o.dia);
  const sinUsar = APERTURAS.filter((a) => a !== "auto" && a !== "nada" && !otras.some((o) => o.apertura === a));
  return (
    <p className="panel-nota">
      {elegida === "nada"
        ? "Sin animación."
        : conEsta.length
          ? `${NOMBRES_APERTURA[elegida as Apertura]} también sale en la${conEsta.length === 1 ? "" : "s"} puerta${conEsta.length === 1 ? "" : "s"} ${conEsta.join(", ").replace(/, ([^,]*)$/, " y $1")}.`
          : `${NOMBRES_APERTURA[elegida as Apertura]} no sale en ninguna otra puerta ✨`}
      {sinUsar.length > 0 && <> Sin usar en ninguna puerta: {sinUsar.map((a) => NOMBRES_APERTURA[a]).join(", ")}.</>}
    </p>
  );
}

const NUEVOS: { tipo: Bloque["tipo"]; etq: string; crear: () => Bloque }[] = [
  { tipo: "foto", etq: "📷 Foto", crear: () => ({ tipo: "foto", archivo: "" }) },
  { tipo: "fotos", etq: "🖼️ Varias fotos", crear: () => ({ tipo: "fotos", archivos: [] }) },
  { tipo: "carta", etq: "💌 Carta", crear: () => ({ tipo: "carta", texto: "" }) },
  { tipo: "audio", etq: "🎧 Audio", crear: () => ({ tipo: "audio", archivo: "" }) },
  { tipo: "video", etq: "🎬 Vídeo", crear: () => ({ tipo: "video", archivo: "" }) },
  { tipo: "vale", etq: "🎟️ Vale", crear: () => ({ tipo: "vale", texto: "" }) },
  { tipo: "steam", etq: "🎮 Juego de Steam", crear: () => ({ tipo: "steam", juego: "" }) },
  { tipo: "cancion", etq: "🎵 Canción", crear: () => ({ tipo: "cancion", url: "" }) },
  { tipo: "texto", etq: "📝 Texto", crear: () => ({ tipo: "texto", texto: "" }) },
];

const mb = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);
const urlArchivo = (dia: number, n: string) => `/config/media/${String(dia).padStart(2, "0")}/${encodeURIComponent(n)}`;

/** Pegatina que lleva otra puerta en su álbum. */
export interface PegatinaOtra {
  dia: number;
  pegatina: string;
  porDefecto: boolean;
}

/** Un sitio al que se puede mover este día: un día preparado o una puerta que aún no toca. */
export interface Destino {
  dia: number;
  titulo: string | null;
}

const nombreHueco = (dia: number) => (dia >= 31 ? `Día preparado ${dia - 30}` : dia === DIA_SECRETO ? "Puerta secreta ✦" : `Puerta ${dia}`);

/** Mover el día a otra puerta. Lo que hubiera allí viene aquí, así que nunca se pierde nada. */
function MoverDia({ dia, destinos, cambios }: { dia: number; destinos: Destino[]; cambios: boolean }) {
  const router = useRouter();
  const [destino, setDestino] = useState(0);
  const [moviendo, setMoviendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const elegido = destinos.find((d) => d.dia === destino);
  const mover = async () => {
    if (!elegido) return;
    setMoviendo(true);
    setError(null);
    const r = await intercambiarAccion(dia, destino);
    setMoviendo(false);
    if (!r.ok) return setError(r.error ?? "No se ha podido mover");
    router.push(`/config/${destino}`);
    router.refresh();
  };
  return (
    <section className="panel-caja">
      <h2>📦 {dia >= 31 ? "Ponerlo en una puerta" : "Mover a otro sitio"}</h2>
      <p className="panel-nota">
        Se lleva todo (bloques, fotos, apertura, código…). Si en el destino ya había algo, se intercambian: lo de allí pasa aquí. Solo salen las
        puertas que aún no puede abrir.
      </p>
      <label className="panel-campo">
        <span>Llevarlo a</span>
        <select value={destino} onChange={(e) => setDestino(Number(e.target.value))}>
          <option value={0}>— elige —</option>
          {destinos.map((d) => (
            <option key={d.dia} value={d.dia}>
              {nombreHueco(d.dia)}
              {d.titulo ? ` · ${d.titulo} (se intercambian)` : " · vacía"}
            </option>
          ))}
        </select>
      </label>
      {cambios && <p className="panel-nota">Guarda primero los cambios: se mueve lo que está guardado.</p>}
      <button className="boton" disabled={!elegido || moviendo || cambios} onClick={mover}>
        {moviendo ? "Moviendo…" : elegido ? `Mover a ${nombreHueco(elegido.dia)}` : "Mover"}
      </button>
      {error && <p className="panel-nota">⚠️ {error}</p>}
    </section>
  );
}

/** Cómo se abre otra puerta (ya resuelta la automática). "reto" = sorpresa, sin animación. */
export interface AperturaOtra {
  dia: number;
  apertura: string;
  /** Si ya toca por fecha (ella ya la ha podido ver). */
  vista: boolean;
}

export function EditorPuerta({
  dia,
  inicial,
  archivos,
  nube,
  pegatinasOtras = [],
  aperturasOtras = [],
  destinos = [],
  abierta = false,
}: {
  dia: number;
  inicial: Puerta;
  archivos: Archivo[];
  nube: boolean;
  pegatinasOtras?: PegatinaOtra[];
  aperturasOtras?: AperturaOtra[];
  /** Si se puede mover (día preparado o puerta futura), a dónde. */
  destinos?: Destino[];
  abierta?: boolean;
}) {
  const router = useRouter();
  const [p, setP] = useState<Puerta>(inicial);
  const [cambios, setCambios] = useState(false);
  const [guardando, empezar] = useTransition();
  const [subiendo, setSubiendoEstado] = useState<string | false>(false);
  const activo = useRef(false);
  const setSubiendo = (v: string | false) => {
    if (v === false || activo.current) setSubiendoEstado(v);
  };
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);

  const cambiar = (nuevo: Puerta) => {
    setP(nuevo);
    setCambios(true);
  };
  const cambiarBloque = (i: number, b: Bloque) => cambiar({ ...p, bloques: p.bloques.map((x, j) => (j === i ? b : x)) });
  const mover = (i: number, d: -1 | 1) => {
    const bl = [...p.bloques];
    const j = i + d;
    if (j < 0 || j >= bl.length) return;
    [bl[i], bl[j]] = [bl[j], bl[i]];
    cambiar({ ...p, bloques: bl });
  };
  const quitar = (i: number) => cambiar({ ...p, bloques: p.bloques.filter((_, j) => j !== i) });

  const avisar = (ok: boolean, texto: string) => {
    setMsg({ ok, texto });
    setTimeout(() => setMsg(null), 3500);
  };

  const guardar = (abrirVista = false) =>
    empezar(async () => {
      const r = await guardarPuertaAccion(dia, p);
      if (r.ok && r.puerta) {
        setP(r.puerta);
        setCambios(false);
        const descartados = p.bloques.length - r.puerta.bloques.length;
        avisar(true, descartados > 0 ? `Guardado ✓ (${descartados} bloque(s) vacío(s) descartado(s))` : "Guardado ✓");
        if (abrirVista) router.push(`/config/${dia}/vista`);
      } else avisar(false, "No se ha podido guardar");
    });

  async function subirANube(lista: File[]): Promise<(Archivo | { error: string })[]> {
    const res: (Archivo | { error: string })[] = [];
    for (const [i, f] of lista.entries()) {
      try {
        let datos: Blob = f;
        let nombre = nombreSeguro(f.name);
        if (f.type.startsWith("image/") && f.type !== "image/gif") {
          try {
            const r = await reducirFoto(f);
            datos = r.datos;
            nombre = nombre.replace(/\.[^.]+$/, "") + r.ext;
          } catch {
            if (/\.(heic|heif)$/i.test(nombre)) throw new Error("no puedo leer fotos HEIC en este navegador; expórtala como JPG");
          }
        }
        if (!nombreValido(nombre)) throw new Error("tipo de archivo no admitido");
        const r = await uploadPresigned(rutaNube(dia, nombre), datos, {
          access: "private",
          handleUploadUrl: "/config/subir-token",
          multipart: datos.size > 20 * 1024 * 1024,
          onUploadProgress: ({ percentage }) => setSubiendo(`Subiendo ${i + 1}/${lista.length}… ${Math.round(percentage)}%`),
        });
        const final = r.pathname.split("/").pop()!;
        const tipo = datos.type.startsWith("image/") ? "imagen" : datos.type.startsWith("audio/") ? "audio" : "video";
        res.push({ nombre: final, tipo, bytes: datos.size, origen: "nube" });
      } catch (e) {
        res.push({ error: `${f.name}: ${(e as Error).message}` });
      }
    }
    return res;
  }

  async function subir(files: FileList | null) {
    if (!files?.length) return;
    activo.current = true;
    setSubiendo("Subiendo…");
    const fd = new FormData();
    for (const f of Array.from(files)) fd.append("archivos", f);
    try {
      const res: (Archivo | { error: string })[] = nube
        ? await subirANube(Array.from(files))
        : await (await fetch(`/config/subir/${dia}`, { method: "POST", body: fd })).json();
      const ok = res.filter((r): r is Archivo => "nombre" in r);
      const errores = res.filter((r): r is { error: string } => "error" in r);
      // Cada archivo subido se añade como bloque, para no tener que hacerlo a mano.
      const nuevos: Bloque[] = ok.map((a) =>
        a.tipo === "imagen" ? { tipo: "foto", archivo: a.nombre } : a.tipo === "audio" ? { tipo: "audio", archivo: a.nombre } : { tipo: "video", archivo: a.nombre },
      );
      if (nuevos.length) cambiar({ ...p, bloques: [...p.bloques, ...nuevos] });
      avisar(!errores.length, errores.length ? errores.map((e) => e.error).join(" · ") : `${ok.length} archivo(s) subido(s) y añadido(s) abajo. Recuerda guardar.`);
      router.refresh();
    } catch {
      avisar(false, "Error al subir");
    } finally {
      activo.current = false;
      setSubiendo(false);
    }
  }

  async function borrar(nombre: string) {
    if (p.bloques.some((b) => JSON.stringify(b).includes(`"${nombre}"`))) {
      avisar(false, `${nombre} se usa en un bloque: quítalo del bloque primero`);
      return;
    }
    const r = await borrarArchivoAccion(dia, nombre);
    if (!r.ok && "error" in r && r.error) avisar(false, r.error);
    router.refresh();
  }

  const de = (t: Archivo["tipo"]) => archivos.filter((a) => a.tipo === t);

  return (
    <main className="panel-main">
      <nav className="panel-nav">
        <Link href="/config">← Todas las puertas</Link>
        <span>
          {dia > 1 && dia <= 24 && <Link href={`/config/${dia - 1}`}>‹ {dia - 1}</Link>}
          {dia < 24 && <Link href={`/config/${dia + 1}`}>{dia + 1} ›</Link>}
        </span>
      </nav>

      <h1 className="panel-titulo-dia">{nombreHueco(dia)}</h1>
      {dia >= 31 && (
        <p className="panel-nota">Ella no ve nada de aquí. Prepáralo, mira la vista previa y cuando lo tengas claro, ponlo en una puerta abajo del todo.</p>
      )}
      {dia === DIA_SECRETO && (
        <p className="panel-nota">Se bloquea y desbloquea desde la página principal de la configuración. Puedes prepararla tranquilo: bloqueada, ella no ve nada.</p>
      )}

      <section className="panel-caja">
        <label className="panel-campo">
          <span>Título</span>
          <input value={p.titulo} onChange={(e) => cambiar({ ...p, titulo: e.target.value })} />
        </label>
        <label className="panel-campo">
          <span>Subtítulo (opcional)</span>
          <input value={p.subtitulo ?? ""} onChange={(e) => cambiar({ ...p, subtitulo: e.target.value })} />
        </label>
        <label className="panel-campo">
          <span>Cómo se abre</span>
          <select value={p.apertura ?? "auto"} onChange={(e) => cambiar({ ...p, apertura: e.target.value as Apertura })}>
            {APERTURAS.map((a) => (
              <option key={a} value={a}>
                {a === "auto" ? `Automática (sería ${NOMBRES_APERTURA[aperturaDe(dia)]})` : `${NOMBRES_APERTURA[a]} · ${textoUsos(a, aperturasOtras)}`}
              </option>
            ))}
          </select>
        </label>
        <UsoAperturas elegida={aperturaDe(dia, p.apertura)} otras={aperturasOtras} />
      </section>

      {dia !== DIA_SECRETO && (
        <section className="panel-caja">
          <h2>🔐 Código para abrirla</h2>
          <p className="panel-nota">
            Opcional. Cuando ya toque por fecha, le saldrá «Esta puerta necesita un código» y no verá nada hasta escribirlo (da igual
            mayúsculas, tildes o espacios). Una vez acertado, ese móvil lo recuerda. Déjalo vacío para una puerta normal.
          </p>
          <label className="panel-campo">
            <span>Código</span>
            <input
              value={p.codigo ?? ""}
              onChange={(e) => cambiar({ ...p, codigo: e.target.value })}
              placeholder="por ejemplo 1312"
              autoComplete="off"
              maxLength={40}
            />
          </label>
        </section>
      )}

      <EditorReto reto={p.reto} cambiar={(reto) => cambiar({ ...p, reto })} imagenes={de("imagen")} dia={dia} />

      {dia !== DIA_SECRETO && <EditorExtras p={p} dia={dia} cambiar={cambiar} otras={pegatinasOtras} abierta={abierta} />}

      <section className="panel-caja">
        <h2>Archivos de esta puerta</h2>
        <label className={`panel-subir ${subiendo ? "subiendo" : ""}`}>
          <input type="file" multiple accept="image/*,audio/*,video/*,.heic,.m4a" onChange={(e) => { subir(e.target.files); e.target.value = ""; }} disabled={!!subiendo} />
          {subiendo || "＋ Subir fotos, audios o vídeos"}
          <small>
            Las fotos se reducen solas.{" "}
            {nube ? "Los vídeos pueden ser grandes: van directos al almacén privado." : "Vídeos: mejor .mp4 de menos de 25 MB."}
          </small>
        </label>
        {archivos.length > 0 && (
          <ul className="panel-archivos">
            {archivos.map((a) => (
              <li key={a.nombre}>
                {a.tipo === "imagen" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urlArchivo(dia, a.nombre)} alt="" />
                ) : (
                  <span className="panel-icono">{a.tipo === "audio" ? "🎧" : "🎬"}</span>
                )}
                <span className="panel-archivo-nombre">{a.nombre}</span>
                <span className={`panel-origen ${a.origen}`}>{a.origen === "nube" ? "nube" : "repo"}</span>
                <span className={`panel-archivo-tam ${a.origen === "repo" && a.bytes > 25 * 1024 * 1024 ? "pesado" : ""}`}>{mb(a.bytes)}</span>
                <button onClick={() => borrar(a.nombre)} title="Borrar archivo">🗑</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel-caja">
        <h2>Lo que hay dentro</h2>
        {p.bloques.length === 0 && <p className="panel-nota">Todavía nada. Sube archivos o añade un bloque.</p>}
        {p.bloques.map((b, i) => (
          <div key={i} className="panel-bloque">
            <div className="panel-bloque-cab">
              <strong>{NUEVOS.find((n) => n.tipo === b.tipo)?.etq}</strong>
              <span>
                <button onClick={() => mover(i, -1)} disabled={i === 0} title="Subir">↑</button>
                <button onClick={() => mover(i, 1)} disabled={i === p.bloques.length - 1} title="Bajar">↓</button>
                <button onClick={() => quitar(i)} title="Quitar">✕</button>
              </span>
            </div>
            <CamposBloque b={b} onChange={(nb) => cambiarBloque(i, nb)} imagenes={de("imagen")} audios={de("audio")} videos={de("video")} dia={dia} />
          </div>
        ))}
        <div className="panel-anadir">
          {NUEVOS.map((n) => (
            <button key={n.tipo} onClick={() => cambiar({ ...p, bloques: [...p.bloques, n.crear()] })}>{n.etq}</button>
          ))}
        </div>
      </section>

      <div className="panel-acciones">
        <button className="panel-boton" onClick={() => guardar()} disabled={guardando}>
          {guardando ? "Guardando…" : cambios ? "Guardar cambios" : "Guardado"}
        </button>
        <button className="panel-boton secundario" onClick={() => guardar(true)} disabled={guardando}>
          Guardar y ver cómo queda
        </button>
      </div>
      {msg && <div className={`panel-toast ${msg.ok ? "" : "error"}`}>{msg.texto}</div>}
      {destinos.length > 0 && <MoverDia dia={dia} destinos={destinos} cambios={cambios} />}
    </main>
  );
}

/* ---------- Texto con botones de formato ---------- */
const BOTONES_FORMATO: { etq: React.ReactNode; titulo: string; marca: string; linea?: boolean }[] = [
  { etq: <b>N</b>, titulo: "Negrita", marca: "**" },
  { etq: <i>C</i>, titulo: "Cursiva", marca: "*" },
  { etq: <s>T</s>, titulo: "Tachado", marca: "~~" },
  { etq: <mark>R</mark>, titulo: "Resaltado", marca: "==" },
  { etq: "❝", titulo: "Cita (trozo de canción)", marca: "> ", linea: true },
];

function AreaFormato({ valor, onChange, rows, placeholder }: { valor: string; onChange: (v: string) => void; rows: number; placeholder?: string }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const aplicar = (marca: string, linea?: boolean) => {
    const el = area.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: z } = el;
    let nuevo: string;
    let selA: number;
    let selZ: number;
    if (linea) {
      // Pone (o quita) "> " al principio de cada línea seleccionada.
      const ini = valor.lastIndexOf("\n", a - 1) + 1;
      const bloque = valor.slice(ini, z);
      const lineas = bloque.split("\n");
      const quitar = lineas.every((l) => l.startsWith(marca));
      const cambiado = lineas.map((l) => (quitar ? l.slice(marca.length) : marca + l)).join("\n");
      nuevo = valor.slice(0, ini) + cambiado + valor.slice(z);
      selA = ini;
      selZ = ini + cambiado.length;
    } else {
      const sel = valor.slice(a, z) || "texto";
      const yaEsta = valor.slice(a - marca.length, a) === marca && valor.slice(z, z + marca.length) === marca;
      if (yaEsta) {
        nuevo = valor.slice(0, a - marca.length) + sel + valor.slice(z + marca.length);
        selA = a - marca.length;
      } else {
        nuevo = valor.slice(0, a) + marca + sel + marca + valor.slice(z);
        selA = a + marca.length;
      }
      selZ = selA + sel.length;
    }
    onChange(nuevo);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(selA, selZ);
    });
  };
  return (
    <div className="panel-formato">
      <div className="panel-formato-botones">
        {BOTONES_FORMATO.map((f) => (
          <button key={f.titulo} type="button" title={f.titulo} aria-label={f.titulo} onMouseDown={(e) => e.preventDefault()} onClick={() => aplicar(f.marca, f.linea)}>
            {f.etq}
          </button>
        ))}
      </div>
      <textarea ref={area} rows={rows} placeholder={placeholder} value={valor} onChange={(e) => onChange(e.target.value)} />
      <small className="panel-nota">Selecciona un trozo y toca un botón. También puedes escribir **negrita**, *cursiva*, ~~tachado~~, ==resaltado== y empezar una línea con &gt; para una cita.</small>
    </div>
  );
}

function SelectorArchivo({ valor, opciones, onChange, vacio = "— elige un archivo —" }: { valor?: string; opciones: Archivo[]; onChange: (v: string) => void; vacio?: string }) {
  return (
    <select value={valor ?? ""} onChange={(e) => onChange(e.target.value)}>
      <option value="">{vacio}</option>
      {opciones.map((a) => (
        <option key={a.nombre} value={a.nombre}>{a.nombre}</option>
      ))}
    </select>
  );
}

function CamposBloque({
  b,
  onChange,
  imagenes,
  audios,
  videos,
  dia,
}: {
  b: Bloque;
  onChange: (b: Bloque) => void;
  imagenes: Archivo[];
  audios: Archivo[];
  videos: Archivo[];
  dia: number;
}) {
  switch (b.tipo) {
    case "foto":
      return (
        <>
          <div className="panel-foto-fila">
            {b.archivo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={urlArchivo(dia, b.archivo)} alt="" className="panel-foto-mini" />
            )}
            <SelectorArchivo valor={b.archivo} opciones={imagenes} onChange={(v) => onChange({ ...b, archivo: v })} />
          </div>
          <input placeholder="Pie de foto (opcional)" value={b.pie ?? ""} onChange={(e) => onChange({ ...b, pie: e.target.value })} />
        </>
      );
    case "fotos":
      return (
        <>
          <div className="panel-multi">
            {imagenes.length === 0 && <span className="panel-nota">Sube fotos primero.</span>}
            {imagenes.map((a) => {
              const marcada = b.archivos.includes(a.nombre);
              return (
                <button
                  key={a.nombre}
                  className={marcada ? "marcada" : ""}
                  onClick={() => onChange({ ...b, archivos: marcada ? b.archivos.filter((x) => x !== a.nombre) : [...b.archivos, a.nombre] })}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={urlArchivo(dia, a.nombre)} alt={a.nombre} />
                  {marcada && <span>{b.archivos.indexOf(a.nombre) + 1}</span>}
                </button>
              );
            })}
          </div>
          <input placeholder="Pie (opcional)" value={b.pie ?? ""} onChange={(e) => onChange({ ...b, pie: e.target.value })} />
        </>
      );
    case "carta":
      return (
        <>
          <AreaFormato rows={8} placeholder="Escribe la carta. Deja una línea en blanco entre párrafos." valor={b.texto} onChange={(v) => onChange({ ...b, texto: v })} />
          <input placeholder="Firma (opcional)" value={b.firma ?? ""} onChange={(e) => onChange({ ...b, firma: e.target.value })} />
        </>
      );
    case "audio":
      return (
        <>
          <SelectorArchivo valor={b.archivo} opciones={audios} onChange={(v) => onChange({ ...b, archivo: v })} />
          <input placeholder="Título (opcional)" value={b.titulo ?? ""} onChange={(e) => onChange({ ...b, titulo: e.target.value })} />
        </>
      );
    case "video":
      return (
        <>
          <SelectorArchivo valor={b.archivo} opciones={videos} onChange={(v) => onChange({ ...b, archivo: v, youtube: v ? undefined : b.youtube })} vacio="— archivo de vídeo, o usa YouTube abajo —" />
          {!b.archivo && <input placeholder="Enlace de YouTube (puede ser vídeo oculto)" value={b.youtube ?? ""} onChange={(e) => onChange({ ...b, youtube: e.target.value })} />}
          {b.archivo && <SelectorArchivo valor={b.poster} opciones={imagenes} onChange={(v) => onChange({ ...b, poster: v })} vacio="— imagen de portada (opcional) —" />}
          {b.archivo && (
            <details className="video-temas" open={!!b.porTema && Object.keys(b.porTema).length > 0}>
              <summary>🎨 Otra versión según el diseño que tenga ella (opcional)</summary>
              {TEMAS.map((tema) => (
                <label key={tema}>
                  {NOMBRES_TEMA[tema]}
                  <SelectorArchivo
                    valor={b.porTema?.[tema]}
                    opciones={videos}
                    onChange={(v) => {
                      const porTema = { ...b.porTema, [tema]: v || undefined };
                      if (!v) delete porTema[tema];
                      onChange({ ...b, porTema: Object.keys(porTema).length ? porTema : undefined });
                    }}
                    vacio="— el de arriba —"
                  />
                </label>
              ))}
            </details>
          )}
          <input placeholder="Título (opcional)" value={b.titulo ?? ""} onChange={(e) => onChange({ ...b, titulo: e.target.value })} />
        </>
      );
    case "vale":
      return (
        <>
          <input placeholder="Vale por… (p. ej. una cena sorpresa)" value={b.texto} onChange={(e) => onChange({ ...b, texto: e.target.value })} />
          <input placeholder="Detalle (opcional)" value={b.detalle ?? ""} onChange={(e) => onChange({ ...b, detalle: e.target.value })} />
        </>
      );
    case "cancion":
      return (
        <>
          <input placeholder="Enlace de Spotify o YouTube" value={b.url} onChange={(e) => onChange({ ...b, url: e.target.value })} />
          <AreaFormato rows={5} placeholder={"Por qué esta canción (opcional)\n\n> Un trozo de la letra"} valor={b.texto ?? ""} onChange={(v) => onChange({ ...b, texto: v })} />
        </>
      );
    case "steam":
      return (
        <>
          <input placeholder="Nombre del juego" value={b.juego} onChange={(e) => onChange({ ...b, juego: e.target.value })} />
          <input
            placeholder="Enlace de la tienda (https://store.steampowered.com/app/…)"
            value={b.url ?? ""}
            onChange={(e) => onChange({ ...b, url: e.target.value })}
          />
          <SelectorArchivo valor={b.archivo} opciones={imagenes} onChange={(v) => onChange({ ...b, archivo: v })} vacio="— miniatura: la de Steam (o elige una foto subida) —" />
          <p className="panel-nota">Sale como vale y, a los 2 segundos de verlo, se sella solo: «Canjeado con éxito, ¡revisa tu cuenta de Steam!».</p>
        </>
      );
    case "texto":
      return <AreaFormato rows={3} valor={b.texto} onChange={(v) => onChange({ ...b, texto: v })} />;
  }
}

/* ---------- Puerta sorpresa ---------- */
function EditorReto({ reto, cambiar, imagenes, dia }: { reto?: Reto; cambiar: (r: Reto | undefined) => void; imagenes: Archivo[]; dia: number }) {
  const tipo = reto?.tipo ?? "ninguno";
  const lineas = (s: string) => s.split("\n");
  const conPregunta = reto && (reto.tipo === "pregunta" || reto.tipo === "opciones") ? reto : null;
  const pista = conPregunta?.pista ?? "";
  const intentos = conPregunta?.intentos ?? 3;

  const elegirTipo = (t: string) => {
    if (t === "ninguno") return cambiar(undefined);
    const pregunta = conPregunta?.pregunta ?? "";
    if (t === "puzle") return cambiar({ tipo: "puzle", foto: imagenes[0]?.nombre ?? "" });
    if (t === "sopa") return cambiar({ tipo: "sopa", palabras: [] });
    if (t === "pregunta") cambiar({ tipo: "pregunta", pregunta, respuestas: [""], intentos, ...(pista && { pista }) });
    if (t === "opciones") cambiar({ tipo: "opciones", pregunta, opciones: ["", "", ""], correcta: 0, intentos, ...(pista && { pista }) });
    if (t === "memoria") cambiar({ tipo: "memoria" });
  };

  return (
    <section className="panel-caja">
      <h2>🎁 Puerta sorpresa</h2>
      <p className="panel-nota">En vez de la animación, tiene que acertar o jugar para abrirla. La respuesta se comprueba en el servidor y la fecha sigue mandando.</p>
      <label className="panel-campo">
        <span>Tipo</span>
        <select value={tipo} onChange={(e) => elegirTipo(e.target.value)}>
          <option value="ninguno">Ninguna (puerta normal)</option>
          <option value="pregunta">❓ Pregunta con respuesta escrita</option>
          <option value="opciones">🔘 Pregunta con opciones</option>
          <option value="memoria">🃏 Minijuego de parejas</option>
          <option value="puzle">🧩 Puzle con una foto</option>
          <option value="sopa">🔠 Sopa de letras</option>
        </select>
      </label>

      {reto?.tipo === "puzle" && (
        <>
          <div className="panel-foto-fila">
            {reto.foto && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={urlArchivo(dia, reto.foto)} alt="" className="panel-foto-mini" />
            )}
            <SelectorArchivo valor={reto.foto} opciones={imagenes} onChange={(v) => cambiar({ ...reto, foto: v })} vacio="— elige la foto del puzle —" />
          </div>
          {imagenes.length === 0 && <p className="panel-nota">Sube antes una foto en «Archivos de esta puerta».</p>}
          <label className="panel-campo">
            <span>Dificultad</span>
            <select value={reto.piezas === 4 ? 4 : 3} onChange={(e) => cambiar({ ...reto, piezas: Number(e.target.value) })}>
              <option value={3}>Fácil: 9 piezas</option>
              <option value={4}>Difícil: 16 piezas</option>
            </select>
          </label>
          <p className="panel-nota">La foto se ve troceada mientras juega, así que mejor una que no destripe la sorpresa. Puede ser la misma que pongas dentro.</p>
        </>
      )}

      {reto?.tipo === "sopa" && (
        <label className="panel-campo">
          <span>Palabras que tiene que encontrar (una por línea, hasta 10, de 2 a 12 letras; los espacios y tildes se quitan)</span>
          <textarea rows={5} value={reto.palabras.join("\n")} onChange={(e) => cambiar({ ...reto, palabras: lineas(e.target.value) })} placeholder={"retiro\npizza\nluna\ncoco"} />
        </label>
      )}

      {reto && (reto.tipo === "pregunta" || reto.tipo === "opciones") && (
        <>
          <label className="panel-campo">
            <span>Pregunta</span>
            <input value={reto.pregunta} onChange={(e) => cambiar({ ...reto, pregunta: e.target.value })} placeholder="¿Dónde nos dimos el primer beso?" />
          </label>

          {reto.tipo === "pregunta" && (
            <label className="panel-campo">
              <span>Respuestas que valen (una por línea; da igual mayúsculas y tildes)</span>
              <textarea rows={3} value={reto.respuestas.join("\n")} onChange={(e) => cambiar({ ...reto, respuestas: lineas(e.target.value) })} placeholder={"retiro\nel retiro\nparque del retiro"} />
            </label>
          )}

          {reto.tipo === "opciones" && (
            <div className="panel-campo">
              <span>Opciones (marca la buena)</span>
              {reto.opciones.map((o, i) => (
                <div key={i} className="panel-opcion">
                  <input type="radio" name="correcta" checked={reto.correcta === i} onChange={() => cambiar({ ...reto, correcta: i })} aria-label="Es la buena" />
                  <input value={o} onChange={(e) => cambiar({ ...reto, opciones: reto.opciones.map((x, j) => (j === i ? e.target.value : x)) })} placeholder={`Opción ${i + 1}`} />
                  {reto.opciones.length > 2 && (
                    <button
                      onClick={() =>
                        cambiar({
                          ...reto,
                          opciones: reto.opciones.filter((_, j) => j !== i),
                          correcta: reto.correcta === i ? 0 : reto.correcta > i ? reto.correcta - 1 : reto.correcta,
                        })
                      }
                      aria-label="Quitar opción"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
              {reto.opciones.length < 6 && (
                <button className="panel-mini" onClick={() => cambiar({ ...reto, opciones: [...reto.opciones, ""] })}>
                  ＋ Añadir opción
                </button>
              )}
            </div>
          )}

          <label className="panel-campo">
            <span>Pista (sale tras el primer fallo, opcional)</span>
            <input value={pista} onChange={(e) => cambiar({ ...reto, pista: e.target.value })} />
          </label>
          <label className="panel-campo">
            <span>Fallos antes de que salga &quot;Me rindo&quot;</span>
            <input type="number" min={1} max={10} value={intentos} onChange={(e) => cambiar({ ...reto, intentos: Number(e.target.value) })} />
          </label>
        </>
      )}

      {reto?.tipo === "memoria" && <p className="panel-nota">Tendrá que encontrar 6 parejas de cartas navideñas para abrirla.</p>}
    </section>
  );
}

/* ---------- Pegatina, mapa y pista de mañana ---------- */
/** "40.4153, -3.6845" (lo que copia Google Maps al tocar un sitio) → { lat, lon }. */
function leerCoordenadas(s: string): { lat: number; lon: number } | null {
  const m = s.match(/(-?\d{1,2}(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:[.,]\d+)?)/);
  if (!m) return null;
  const lat = Number(m[1].replace(",", "."));
  const lon = Number(m[2].replace(",", "."));
  return Math.abs(lat) <= 85 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

/** "2, 7 y 15" */
const listaDias = (ds: number[]) => (ds.length > 1 ? `${ds.slice(0, -1).join(", ")} y ${ds[ds.length - 1]}` : `${ds[0]}`);

function EditorExtras({
  p,
  dia,
  cambiar,
  otras,
  abierta,
}: {
  p: Puerta;
  dia: number;
  cambiar: (p: Puerta) => void;
  otras: PegatinaOtra[];
  abierta: boolean;
}) {
  const [coords, setCoords] = useState(p.lugar ? `${p.lugar.lat}, ${p.lugar.lon}` : "");
  const lugar = p.lugar ?? { nombre: "", lat: NaN, lon: NaN };
  const ponerLugar = (l: Partial<NonNullable<Puerta["lugar"]>>) => {
    const n = { ...lugar, ...l };
    cambiar({ ...p, lugar: n.nombre || Number.isFinite(n.lat) ? n : undefined });
  };
  const cambiarCoords = (s: string) => {
    setCoords(s);
    const c = leerCoordenadas(s);
    ponerLugar(c ?? { lat: NaN, lon: NaN });
  };
  const coordsMal = coords.trim() !== "" && !leerCoordenadas(coords);
  const faltaAlgo = !!p.lugar && (!p.lugar.nombre.trim() || !Number.isFinite(p.lugar.lat));

  // Cuántas veces sale cada pegatina en el álbum: las otras 23 puertas más la que se está editando.
  const actual = pegatinaDe(dia, p.pegatina);
  const cuentaActual = abierta || !!p.pegatina?.trim(); // en una puerta futura, la de por defecto aún no cuenta
  const usos = new Map<string, PegatinaOtra[]>();
  for (const o of otras) usos.set(o.pegatina, [...(usos.get(o.pegatina) ?? []), o]);
  const propiasOtras = [...usos.keys()].filter((e) => !(PEGATINAS as readonly string[]).includes(e));
  const repetida = usos.get(actual) ?? [];
  const sinUsar = PEGATINAS.filter((e) => !(e === actual && cuentaActual) && !usos.has(e));

  return (
    <section className="panel-caja">
      <h2>⭐ Pegatina, mapa y pista</h2>

      <div className="panel-campo">
        <span>Pegatina para su álbum (si no eliges, sale {pegatinaDe(dia)})</span>
        <div className="panel-pegatinas">
          {[...PEGATINAS, ...propiasOtras].map((e) => {
            const n = (usos.get(e)?.length ?? 0) + (actual === e && cuentaActual ? 1 : 0);
            return (
              <button
                key={e}
                className={`${actual === e ? "marcada" : ""} ${n === 0 ? "sin-usar" : ""}`}
                onClick={() => cambiar({ ...p, pegatina: e })}
                title={n === 0 ? "Aún no se la has puesto" : `Puesta ${n} ${n === 1 ? "vez" : "veces"}`}
              >
                {e}
                <span className="panel-pegatina-usos">{n === 0 ? "nueva" : `×${n}`}</span>
              </button>
            );
          })}
          <input
            value={p.pegatina && !(PEGATINAS as readonly string[]).includes(p.pegatina) ? p.pegatina : ""}
            onChange={(e) => cambiar({ ...p, pegatina: e.target.value })}
            placeholder="u otro emoji"
            aria-label="Otro emoji"
          />
        </div>
        <small className="panel-nota">
          El número es cuántas veces se la has puesto: las que elegiste en cualquier puerta y, en las puertas ya abiertas, la de por
          defecto si no elegiste ninguna. Las puertas futuras sin elegir no cuentan.
          {repetida.length > 0 && (
            <>
              {" "}
              {actual} ya está en la puerta {listaDias(repetida.map((o) => o.dia))}
              {repetida.some((o) => o.porDefecto) && ` (por defecto en la ${listaDias(repetida.filter((o) => o.porDefecto).map((o) => o.dia))})`}.
            </>
          )}
          {sinUsar.length > 0 && <> Sin usar todavía: {sinUsar.join(" ")}</>}
        </small>
      </div>

      <div className="panel-campo">
        <span>📍 Sitio vuestro para el mapa de recuerdos (opcional)</span>
        <input value={lugar.nombre} onChange={(e) => ponerLugar({ nombre: e.target.value })} placeholder="Nombre del sitio: El Retiro" />
        <input value={coords} onChange={(e) => cambiarCoords(e.target.value)} placeholder="Coordenadas: 40.4153, -3.6845" inputMode="decimal" />
        <textarea rows={2} value={lugar.nota ?? ""} onChange={(e) => ponerLugar({ nota: e.target.value })} placeholder="Qué pasó allí (opcional)" />
        <small className="panel-nota">
          En Google Maps mantén pulsado el sitio y copia los números que salen arriba. {coordsMal && "⚠️ No entiendo esas coordenadas."}
          {faltaAlgo && !coordsMal && " ⚠️ Faltan el nombre o las coordenadas: sin los dos no sale en el mapa."}
        </small>
      </div>

      {dia < 24 && (
        <label className="panel-campo">
          <span>🔮 Pista de lo que trae la puerta {dia + 1} (sale al final de esta, opcional)</span>
          <input value={p.pistaManana ?? ""} onChange={(e) => cambiar({ ...p, pistaManana: e.target.value })} placeholder="Mañana toca algo que suena…" />
        </label>
      )}
    </section>
  );
}
