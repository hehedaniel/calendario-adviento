import Link from "next/link";
import { preload } from "react-dom";
import { VideoTema } from "./VideoTema";
import { aperturaDe } from "@/lib/ajustes";
import { imagenesDe } from "@/lib/imagenes";
import { pegatinaDe, type Ajustes, type Bloque, type Puerta, type RetoPublico } from "@/lib/tipos";
import { urlIncrustada } from "./incrustar";
import { Revelado } from "./Revelado";
import { ValeSteam } from "./ValeSteam";
import { EnLinea, TextoConFormato } from "./Formato";

const Parrafos = TextoConFormato;

/** Lo que la puerta añade a sus colecciones: pegatina, sitio del mapa y pista de mañana. */
function ExtrasPuerta({ dia, puerta, base, enlaces }: { dia: number; puerta: Puerta; base: string; enlaces: boolean }) {
  const enlace = (ruta: string, texto: string) =>
    enlaces ? (
      <Link href={`${base}${ruta}`} className="extra-enlace">
        {texto}
      </Link>
    ) : (
      <span className="extra-enlace">{texto}</span>
    );
  return (
    <div className="extras-puerta">
      {dia >= 1 && dia <= 24 && (
        <div className="extra extra-pegatina">
          <span className="extra-pegatina-dibujo" aria-hidden>
            {pegatinaDe(dia, puerta.pegatina)}
          </span>
          <span>
            <strong>¡Pegatina nueva!</strong>
            {enlace("/pegatinas", "Ver tu álbum →")}
          </span>
        </div>
      )}
      {puerta.lugar && (
        <div className="extra extra-lugar">
          <span className="extra-icono" aria-hidden>
            📍
          </span>
          <span>
            <strong>Nuevo sitio en el mapa: {puerta.lugar.nombre}</strong>
            {enlace("/mapa", "Ver el mapa →")}
          </span>
        </div>
      )}
      {puerta.pistaManana && dia < 24 && (
        <div className="extra extra-pista">
          <span className="extra-icono" aria-hidden>
            🔮
          </span>
          <span>
            <strong>Pista de mañana</strong>
            <span><EnLinea texto={puerta.pistaManana} /></span>
          </span>
        </div>
      )}
    </div>
  );
}

function VistaBloque({ b }: { b: Bloque }) {
  switch (b.tipo) {
    case "foto":
      return (
        <figure className="bloque bloque-foto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.archivo} alt={b.pie ?? ""} />
          {b.pie && <figcaption><EnLinea texto={b.pie} /></figcaption>}
        </figure>
      );
    case "fotos":
      return (
        <figure className="bloque bloque-fotos">
          <div className="carrusel">
            {b.archivos.map((a, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={a} src={a} alt={`Foto ${i + 1}`} />
            ))}
          </div>
          {b.pie && <figcaption><EnLinea texto={b.pie} /></figcaption>}
        </figure>
      );
    case "carta":
      return (
        <article className="bloque bloque-carta">
          <Parrafos texto={b.texto} />
          {b.firma && <p className="carta-firma">{b.firma}</p>}
        </article>
      );
    case "audio":
      return (
        <div className="bloque bloque-audio">
          {b.titulo && <p className="bloque-titulo">🎧 {b.titulo}</p>}
          <audio controls preload="metadata" src={b.archivo} />
        </div>
      );
    case "video": {
      const yt = b.youtube ? urlIncrustada(b.youtube) : null;
      return (
        <div className="bloque bloque-video">
          {b.titulo && <p className="bloque-titulo">🎬 {b.titulo}</p>}
          {yt ? (
            <iframe
              src={yt.src}
              title={b.titulo ?? "Vídeo"}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="video-incrustado"
            />
          ) : (
            <VideoTema archivo={b.archivo} porTema={b.porTema} poster={b.poster} />
          )}
        </div>
      );
    }
    case "vale":
      return (
        <div className="bloque bloque-vale">
          <span className="vale-etq">Vale por</span>
          <span className="vale-texto">{b.texto}</span>
          {b.detalle && <span className="vale-detalle"><EnLinea texto={b.detalle} /></span>}
          <span className="vale-sello">Válido para siempre</span>
          <span className="vale-cartera">👛 Guardado en tu cartera</span>
        </div>
      );
    case "steam":
      return <ValeSteam juego={b.juego} url={b.url} imagen={b.archivo} />;
    case "cancion": {
      const inc = urlIncrustada(b.url);
      return (
        <div className="bloque bloque-cancion">
          {inc ? (
            <iframe
              src={inc.src}
              title="Canción"
              className={inc.tipo === "spotify" ? "spotify" : "video-incrustado"}
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              loading="lazy"
            />
          ) : (
            <a href={b.url} target="_blank" rel="noreferrer" className="boton">
              Escuchar la canción
            </a>
          )}
          {b.texto && (
            <div className="cancion-texto">
              <Parrafos texto={b.texto} />
            </div>
          )}
        </div>
      );
    }
    case "texto":
      return (
        <div className="bloque bloque-texto">
          <Parrafos texto={b.texto} />
        </div>
      );
  }
}

export function VistaPuerta({
  dia,
  puerta,
  ajustes,
  volver = "/",
  vistaPrevia = false,
  base = "",
  reto,
  secreta = false,
  pie,
}: {
  /** Lo que va después del contenido (pista de la secreta, respuesta…). Solo en la web real. */
  pie?: React.ReactNode;
  /** La puerta escondida: sin fecha, sin orden y con una estrella en vez del número. */
  secreta?: boolean;
  dia: number;
  puerta: Puerta;
  ajustes: Ajustes;
  volver?: string;
  vistaPrevia?: boolean;
  base?: string;
  /** Reto pendiente. Entonces `puerta` llega vacía: el contenido no sale del servidor hasta superarlo.
   *  En la vista previa sí llega (es el panel), y se enseña al superar el reto. */
  reto?: RetoPublico;
}) {
  const especial = dia === 24;
  // Las fotos de la puerta empiezan a descargarse en cuanto llega la página, antes de la animación.
  for (const url of imagenesDe(puerta)) preload(url, { as: "image", fetchPriority: "high" });
  const contenido = (
    <main className={`vista-puerta ${especial ? "especial" : ""}`}>
      <Link href={volver} className="boton-volver arriba">
        ← {vistaPrevia ? "Configuración" : "Calendario"}
      </Link>
      <header className="vista-cabecera">
        <span className="vista-dia">{secreta ? "Puerta secreta ✦" : especial ? "Nochebuena" : `${dia} de diciembre`}</span>
        <h1>{puerta.titulo}</h1>
        {puerta.subtitulo && <p className="vista-subtitulo">{puerta.subtitulo}</p>}
      </header>
      <div className="vista-bloques">
        {puerta.bloques.map((b, i) => (
          <VistaBloque key={i} b={b} />
        ))}
      </div>
      {!secreta && <ExtrasPuerta dia={dia} puerta={puerta} base={base} enlaces={!vistaPrevia} />}
      {pie}
      <Link href={volver} className="boton-volver">
        ← {vistaPrevia ? "Volver a la configuración" : "Volver al calendario"}
      </Link>
    </main>
  );
  return (
    <Revelado
      key={vistaPrevia ? `prev-${Date.now()}` : `${dia}-${reto ? "reto" : "abierta"}`}
      dia={dia}
      modo={reto || puerta.reto ? "nada" : aperturaDe(dia, puerta.apertura)}
      reto={reto}
      obligarOrden={ajustes.obligarOrden && !vistaPrevia && !secreta}
      rotulo={secreta ? "✦" : dia > 30 ? "✎" : undefined}
      conDestellos={ajustes.efectos.destellos}
      especial={especial}
      vistaPrevia={vistaPrevia}
      base={base}
    >
      {contenido}
    </Revelado>
  );
}
