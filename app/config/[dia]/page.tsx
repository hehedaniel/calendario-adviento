import { notFound } from "next/navigation";
import { EditorPuerta } from "@/components/panel/EditorPuerta";
import { soloAdmin, usaNube } from "@/lib/admin";
import { BORRADORES, esDiaPanel, esMovible, estadoPuerta } from "@/lib/fechas";
import { leerPuertaCruda, listarArchivos } from "@/lib/panel";
import { aperturaDe } from "@/lib/ajustes";
import { pegatinaDe } from "@/lib/tipos";

export default async function PaginaEditar({ params }: { params: Promise<{ dia: string }> }) {
  await soloAdmin();
  const dia = Number((await params).dia);
  if (!esDiaPanel(dia)) notFound();
  const otrosDias = Array.from({ length: 24 }, (_, i) => i + 1).filter((d) => d !== dia);
  const huecos = esMovible(dia) ? [...BORRADORES, ...Array.from({ length: 24 }, (_, i) => i + 1)].filter((d) => d !== dia && esMovible(d)) : [];
  const [puerta, archivos, otras, aperturasOtras, destinos] = await Promise.all([
    leerPuertaCruda(dia),
    listarArchivos(dia, { fresco: true }),
    // Pegatinas ya puestas en las otras puertas: las elegidas a mano y, en las puertas ya abiertas,
    // también la de por defecto (es la que ella tiene en el álbum). Las futuras sin elegir no cuentan.
    Promise.all(
      otrosDias.map(async (d) => {
        const propia = (await leerPuertaCruda(d))?.pegatina?.trim();
        if (!propia && estadoPuerta(d) === "futura") return null;
        return { dia: d, pegatina: pegatinaDe(d, propia), porDefecto: !propia };
      }),
    ).then((l) => l.filter((x) => x !== null)),
    // Cómo se abre cada una de las otras puertas, para no repetir mucho ninguna.
    Promise.all(
      otrosDias.map(async (d) => {
        const o = await leerPuertaCruda(d);
        return { dia: d, apertura: o?.reto ? "reto" : aperturaDe(d, o?.apertura), vista: estadoPuerta(d) !== "futura" };
      }),
    ),
    Promise.all(huecos.map(async (d) => ({ dia: d, titulo: (await leerPuertaCruda(d))?.titulo ?? null }))),
  ]);
  return (
    <EditorPuerta
      key={dia}
      dia={dia}
      inicial={puerta ?? { titulo: `Puerta ${dia}`, bloques: [] }}
      archivos={archivos}
      nube={usaNube()}
      pegatinasOtras={otras}
      aperturasOtras={aperturasOtras}
      destinos={destinos}
      abierta={estadoPuerta(dia) !== "futura"}
    />
  );
}
