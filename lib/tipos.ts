// Tipos del contenido de una puerta (content/NN/puerta.json)

export type Bloque =
  | { tipo: "foto"; archivo: string; pie?: string }
  | { tipo: "fotos"; archivos: string[]; pie?: string }
  | { tipo: "carta"; texto: string; firma?: string }
  | { tipo: "audio"; archivo: string; titulo?: string }
  | { tipo: "video"; archivo?: string; youtube?: string; poster?: string; titulo?: string; porTema?: Partial<Record<Tema, string>> }
  | { tipo: "vale"; texto: string; detalle?: string }
  | { tipo: "cancion"; url: string; texto?: string }
  /** Vale por un juego de Steam ya regalado: a los 2 s de verlo se marca solo como canjeado. */
  | { tipo: "steam"; juego: string; url?: string; archivo?: string }
  | { tipo: "texto"; texto: string };

export const APERTURAS = [
  "auto",
  "regalo",
  "rasca",
  "sobre",
  "hielo",
  "telon",
  "bola",
  "vaho",
  "calcetin",
  "galleta",
  "pergamino",
  "puzle",
  "copo",
  "llave",
  "cascanueces",
  "velas",
  "muneco",
  "estrella",
  "nada",
] as const;
export type Apertura = (typeof APERTURAS)[number];

export const TEMAS = ["clasico", "noche", "bosque"] as const;
export type Tema = (typeof TEMAS)[number];

export interface Ajustes {
  tema: Tema;
  obligarOrden: boolean;
  efectos: { nieve: boolean; luces: boolean; destellos: boolean };
}

export interface Puerta {
  titulo: string;
  /** Cómo se destapa el contenido la primera vez. "auto" va rotando según el día. */
  apertura?: Apertura;
  subtitulo?: string;
  bloques: Bloque[];
  /** Puerta sorpresa: en vez de la apertura, hay que superar esto. Las respuestas nunca salen del servidor. */
  reto?: Reto;
  /** Pista misteriosa de lo que trae la puerta de mañana. Sale al final de esta. */
  pistaManana?: string;
  /** Pegatina para su álbum (un emoji). Si no se pone, cada día trae una distinta. */
  pegatina?: string;
  /** Sitio vuestro que se desbloquea en el mapa de recuerdos. */
  lugar?: Lugar;
  /** Código para abrirla (además de la fecha). Nunca sale del servidor. */
  codigo?: string;
}

export interface Lugar {
  nombre: string;
  lat: number;
  lon: number;
  nota?: string;
}

/** Pegatinas por defecto: una distinta para cada día. */
export const PEGATINAS = [
  "⛄", "🎄", "🦌", "🎁", "🍪", "🧦", "🔔", "⭐", "🕯️", "🎅", "🛷", "❄️",
  "🧣", "🍬", "🤶", "☕", "🎶", "🌟", "🧤", "🍫", "🏔️", "🎀", "🥂", "🌠",
] as const;

export const pegatinaDe = (dia: number, propia?: string) => propia?.trim() || PEGATINAS[(dia - 1) % PEGATINAS.length];

export const TIPOS_RETO = ["pregunta", "opciones", "memoria", "puzle", "sopa"] as const;

export type Reto =
  /** Pregunta de respuesta libre. Vale cualquiera de `respuestas` (sin importar mayúsculas, tildes ni signos). */
  | { tipo: "pregunta"; pregunta: string; respuestas: string[]; pista?: string; intentos?: number }
  /** Pregunta con varias opciones; `correcta` es la posición de la buena (empezando en 0). */
  | { tipo: "opciones"; pregunta: string; opciones: string[]; correcta: number; pista?: string; intentos?: number }
  /** Minijuego de parejas. */
  | { tipo: "memoria" }
  /** Puzle con una foto de la puerta: `foto` es un archivo de la puerta; `piezas` por lado (3 o 4). */
  | { tipo: "puzle"; foto: string; piezas?: number }
  /** Sopa de letras con palabras vuestras. */
  | { tipo: "sopa"; palabras: string[] };

/** Lo que sí puede ver el navegador de un reto: sin respuestas. */
export type RetoPublico =
  | { tipo: "pregunta"; pregunta: string; pista?: string; intentos: number }
  | { tipo: "opciones"; pregunta: string; opciones: string[]; pista?: string; intentos: number }
  | { tipo: "memoria" }
  | { tipo: "puzle"; foto: string; piezas: number }
  | { tipo: "sopa"; palabras: string[] };

/** Lo que llega al navegador por cada puerta en la cuadrícula: nada de contenido. */
export interface PuertaResumen {
  dia: number;
  abierta: boolean;
  apertura: number;
}
