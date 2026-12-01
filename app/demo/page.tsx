import type { Metadata } from "next";
import { CalendarioDemo } from "@/components/CalendarioDemo";
import { leerAjustes } from "@/lib/almacen";
import { ANIO } from "@/lib/config";
import { leerExtras } from "@/lib/extras";
import { aperturaPuerta, instanteLocal } from "@/lib/fechas";
import type { PuertaResumen } from "@/lib/tipos";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Calendario de adviento · prueba" };

const ORDEN = [7, 15, 2, 21, 11, 4, 18, 9, 24, 13, 1, 20, 6, 16, 10, 23, 3, 12, 19, 8, 14, 22, 5, 17];

// En la demo todas las puertas están abiertas y se hace como si fuera Nochebuena.
// Es solo lo que se muestra aquí: la fecha real del servidor no cambia para el resto de la web.
export default async function Demo() {
  const [ajustes, extras] = await Promise.all([leerAjustes(), leerExtras(true)]);
  const puertas: PuertaResumen[] = ORDEN.map((dia) => ({ dia, abierta: true, apertura: aperturaPuerta(dia) }));
  return (
    <CalendarioDemo
      puertas={puertas}
      ahoraServidor={instanteLocal(ANIO, 12, 24, 12)}
      obligarOrden={ajustes.obligarOrden}
      luces={ajustes.efectos.luces}
      nieve={ajustes.efectos.nieve}
      conVale={extras.filter((e) => e.vales.length).map((e) => e.dia)}
      conLugar={extras.filter((e) => e.lugar).map((e) => e.dia)}
    />
  );
}
