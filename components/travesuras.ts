// Lo que pasa cuando se pulsa una puerta que todavía no toca: mensajes que van subiendo de tono
// y, si insiste, un baneo de mentira. Todo se guarda en este móvil y se perdona al día siguiente.

export const FAVORITA = "Te quiero, pero no tanto como para abrírtela antes.";

const EXTRAS = [
  "Esa puerta está más cerrada que el Mercadona un domingo.",
  "Spoiler: no se abre. Fin del spoiler.",
  "¿Y si te digo que lo bonito es esperar? … Vale, yo tampoco me lo creo.",
  "Papá Noel te está mirando. Y no le está gustando.",
  "Error 404: paciencia no encontrada.",
  "Esta puerta tiene más seguridad que tu móvil.",
  "Tranquila, que a este ritmo te vas a gastar los clics antes de Navidad.",
];

/** Cuántos toques hay en cada vuelta antes del baneo (el último toque es el baneo). */
const PASOS_POR_VUELTA = 8;
const BANEO_BASE = 30_000;
const BANEO_MAX = 30 * 60_000;

export type Expediente = {
  /** Día (AAAA-MM-DD en la zona del calendario) al que pertenece todo esto. */
  dia: string;
  paso: number;
  baneos: number;
  intentos: number;
  banHasta: number;
  /** Frases extra que quedan por salir antes de repetir. */
  bolsa: number[];
  ultimaExtra: number;
  /** Intentos por puerta, para saber cuál ha sufrido más. */
  porPuerta: Record<number, number>;
};

export type Respuesta =
  | { tipo: "mensaje"; texto: string; nivel: number; favorita?: boolean }
  | { tipo: "baneo"; hasta: number };

const clave = (base: string) => (base ? `travesuras${base.replace(/\//g, "-")}` : "travesuras");

export function diaDe(t: number, zona: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: zona }).format(new Date(t));
  } catch {
    return new Date(t).toISOString().slice(0, 10);
  }
}

function nuevo(dia: string): Expediente {
  return { dia, paso: 0, baneos: 0, intentos: 0, banHasta: 0, bolsa: [], ultimaExtra: -1, porPuerta: {} };
}

/** Lee el expediente de hoy; si es de otro día, todo perdonado. */
export function leerExpediente(base: string, t: number, zona: string): Expediente {
  const hoy = diaDe(t, zona);
  try {
    const e = JSON.parse(localStorage.getItem(clave(base)) || "null") as Expediente | null;
    if (e && e.dia === hoy) return { ...nuevo(hoy), ...e };
  } catch {}
  return nuevo(hoy);
}

export function guardarExpediente(base: string, e: Expediente) {
  try {
    localStorage.setItem(clave(base), JSON.stringify(e));
  } catch {}
}

export function duracionBaneo(numero: number): number {
  return Math.min(BANEO_BASE * 2 ** Math.max(0, numero - 1), BANEO_MAX);
}

function sacarExtra(e: Expediente): string {
  if (e.bolsa.length === 0) {
    const todas = EXTRAS.map((_, i) => i);
    for (let i = todas.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [todas[i], todas[j]] = [todas[j], todas[i]];
    }
    // Que al rellenar la bolsa no salga la misma que la última.
    if (todas[0] === e.ultimaExtra) todas.push(todas.shift()!);
    e.bolsa = todas;
  }
  const i = e.bolsa.shift()!;
  e.ultimaExtra = i;
  return EXTRAS[i];
}

/** "3 días y 5 horas", "4 horas y 10 minutos", "2 minutos y 8 segundos". */
export function faltaPara(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = s % 60;
  const n = (v: number, uno: string, varios: string) => `${v} ${v === 1 ? uno : varios}`;
  if (d > 0) {
    if (h > 0) return `${n(d, "día", "días")} y ${n(h, "hora", "horas")}`;
    return m > 0 ? `${n(d, "día", "días")} y ${n(m, "minuto", "minutos")}` : n(d, "día", "días");
  }
  if (h > 0) return `${n(h, "hora", "horas")} y ${n(m, "minuto", "minutos")}`;
  if (m > 0) return `${n(m, "minuto", "minutos")} y ${n(seg, "segundo", "segundos")}`;
  return n(seg, "segundo", "segundos");
}

/** Apunta un intento sobre una puerta cerrada y decide qué contestar. Modifica `e`. */
export function intentar(e: Expediente, dia: number, faltaMs: number, t: number): Respuesta {
  e.intentos += 1;
  e.porPuerta[dia] = (e.porPuerta[dia] ?? 0) + 1;
  const paso = e.paso;
  e.paso = (paso + 1) % PASOS_POR_VUELTA;
  const falta = faltaPara(faltaMs);

  switch (paso) {
    case 0:
      return e.baneos > 0
        ? { tipo: "mensaje", nivel: 1, texto: `Reincidente detectada 🚨 Siguen faltando ${falta}.` }
        : { tipo: "mensaje", nivel: 1, texto: `Cariiiiñooo, aún faltan ${falta} 🙂` };
    case 2:
      return { tipo: "mensaje", nivel: 2, texto: "Que nooo, que no es el día. Paciencia, que la sorpresa merece la pena." };
    case 4:
      return { tipo: "mensaje", nivel: 3, texto: "Oye, tú entiendes que no se abren antes de tiempo, ¿verdad? 🤨" };
    case 5:
      return { tipo: "mensaje", nivel: 3, texto: FAVORITA, favorita: true };
    case 6:
      return { tipo: "mensaje", nivel: 4, texto: "He avisado al elfo de seguridad. Está tomando nota. 📝" };
    case 7: {
      e.baneos += 1;
      e.banHasta = t + duracionBaneo(e.baneos);
      return { tipo: "baneo", hasta: e.banHasta };
    }
    default:
      return { tipo: "mensaje", nivel: paso < 3 ? 1 : 2, texto: sacarExtra(e) };
  }
}

export function puertaMasAcosada(e: Expediente): number | null {
  let mejor: number | null = null;
  for (const [d, n] of Object.entries(e.porPuerta)) if (mejor === null || n > e.porPuerta[mejor]) mejor = Number(d);
  return mejor;
}
