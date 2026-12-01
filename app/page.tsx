import { Calendario } from "@/components/Calendario";
import { PantallaPin } from "@/components/PantallaPin";
import { leerAjustes } from "@/lib/almacen";
import { NOMBRE, ZONA } from "@/lib/config";
import { aperturaPuerta, ahora, estadoPuerta, finCalendario } from "@/lib/fechas";
import { haySesion } from "@/lib/sesion";
import type { PuertaResumen } from "@/lib/tipos";

export const dynamic = "force-dynamic";

// Orden desordenado, como en un calendario de verdad. La 24 va grande.
const ORDEN = [7, 15, 2, 21, 11, 4, 18, 9, 24, 13, 1, 20, 6, 16, 10, 23, 3, 12, 19, 8, 14, 22, 5, 17];

export default async function Inicio() {
  if (!(await haySesion())) return <PantallaPin />;

  const ajustes = await leerAjustes();
  const t = ahora();
  const terminado = t >= finCalendario();
  const puertas: PuertaResumen[] = ORDEN.map((dia) => ({
    dia,
    abierta: estadoPuerta(dia, t) === "abierta",
    apertura: aperturaPuerta(dia),
  }));

  return (
    <Calendario
      nombre={NOMBRE}
      puertas={puertas}
      ahoraServidor={t}
      terminado={terminado}
      obligarOrden={ajustes.obligarOrden}
      luces={ajustes.efectos.luces}
      nieve={ajustes.efectos.nieve}
      zona={ZONA}
    />
  );
}
