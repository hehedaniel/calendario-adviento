import { notFound } from "next/navigation";
import { EditorPuerta } from "@/components/panel/EditorPuerta";
import { soloAdmin, usaNube } from "@/lib/admin";
import { esDiaPanel } from "@/lib/fechas";
import { leerPuertaCruda, listarArchivos } from "@/lib/panel";

export default async function PaginaEditar({ params }: { params: Promise<{ dia: string }> }) {
  await soloAdmin();
  const dia = Number((await params).dia);
  if (!esDiaPanel(dia)) notFound();
  const [puerta, archivos] = await Promise.all([leerPuertaCruda(dia), listarArchivos(dia)]);
  return (
    <EditorPuerta
      key={dia}
      dia={dia}
      inicial={puerta ?? { titulo: `Puerta ${dia}`, bloques: [] }}
      archivos={archivos}
      nube={usaNube()}
    />
  );
}
