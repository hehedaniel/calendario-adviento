import { notFound } from "next/navigation";
import { EditorPuerta } from "@/components/panel/EditorPuerta";
import { soloAdmin, usaNube } from "@/lib/admin";
import { esDiaPanel } from "@/lib/fechas";
import { leerPuertaCruda, listarArchivos } from "@/lib/panel";
import { pegatinaDe } from "@/lib/tipos";

export default async function PaginaEditar({ params }: { params: Promise<{ dia: string }> }) {
  await soloAdmin();
  const dia = Number((await params).dia);
  if (!esDiaPanel(dia)) notFound();
  const otrosDias = Array.from({ length: 24 }, (_, i) => i + 1).filter((d) => d !== dia);
  const [puerta, archivos, otras] = await Promise.all([
    leerPuertaCruda(dia),
    listarArchivos(dia),
    // Pegatina que sale en el álbum en cada una de las otras puertas (la elegida o la de por defecto).
    Promise.all(
      otrosDias.map(async (d) => {
        const propia = (await leerPuertaCruda(d))?.pegatina?.trim();
        return { dia: d, pegatina: pegatinaDe(d, propia), porDefecto: !propia };
      }),
    ),
  ]);
  return (
    <EditorPuerta
      key={dia}
      dia={dia}
      inicial={puerta ?? { titulo: `Puerta ${dia}`, bloques: [] }}
      archivos={archivos}
      nube={usaNube()}
      pegatinasOtras={otras}
    />
  );
}
