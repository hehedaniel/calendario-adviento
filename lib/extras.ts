import "server-only";
import { leerPuertaSinComprobar } from "./almacen";
import { leerPuertaDemo } from "./demo";
import { BORRADORES, estadoPuerta } from "./fechas";
import { retoSuperado } from "./reto";
import { faltaCodigo } from "./codigo";
import { pegatinaDe, type Lugar, type Puerta } from "./tipos";

/** Lo que cada puerta ya abierta aporta a la cartera, el mapa y el álbum de pegatinas. */
export interface ExtraDia {
  dia: number;
  titulo: string;
  pegatina: string;
  lugar?: Lugar;
  vales: { i: number; texto: string; detalle?: string }[];
}

function extraDe(dia: number, p: Puerta | null): ExtraDia {
  const vales: ExtraDia["vales"] = [];
  (p?.bloques ?? []).forEach((b, i) => {
    if (b.tipo === "vale") vales.push({ i, texto: b.texto, ...(b.detalle && { detalle: b.detalle }) });
  });
  return { dia, titulo: p?.titulo ?? `Puerta ${dia}`, pegatina: pegatinaDe(dia, p?.pegatina), ...(p?.lugar && { lugar: p.lugar }), vales };
}

/**
 * Solo las puertas que ya se pueden abrir por fecha y, si son sorpresa o con código, ya superadas.
 * De las futuras no se lee nada. El navegador además esconde las que aún no ha abierto en ese móvil.
 */
export async function leerExtras(demo: boolean): Promise<ExtraDia[]> {
  const dias = Array.from({ length: 24 }, (_, i) => i + 1).filter((d) => demo || estadoPuerta(d) !== "futura");
  const res = await Promise.all(
    dias.map(async (dia) => {
      const p = demo ? await leerPuertaDemo(dia) : await leerPuertaSinComprobar(dia);
      if (p?.reto && !(await retoSuperado(dia, demo))) return null;
      if (!demo && (await faltaCodigo(dia, p))) return null;
      return extraDe(dia, p);
    }),
  );
  return res.filter((x): x is ExtraDia => !!x);
}

/** Para el panel: todas las puertas con contenido y los días preparados, sin mirar fechas. Solo para admin. */
export async function leerExtrasPanel(): Promise<ExtraDia[]> {
  const dias = [...Array.from({ length: 24 }, (_, i) => i + 1), ...BORRADORES];
  const res = await Promise.all(
    dias.map(async (dia) => {
      const p = await leerPuertaSinComprobar(dia);
      return p ? extraDe(dia, p) : null;
    }),
  );
  return res.filter((x): x is ExtraDia => !!x);
}
