import { notFound } from "next/navigation";
import { VistaPuerta } from "@/components/VistaPuerta";
import { leerAjustes } from "@/lib/almacen";
import { leerPuertaParaVistaPrevia } from "@/lib/contenido";
import { soloAdmin } from "@/lib/admin";
import { esDiaPanel } from "@/lib/fechas";
import { DIA_SECRETO } from "@/lib/secreta-dia";
import { retoPublico } from "@/lib/reto";

export default async function VistaPrevia({ params }: { params: Promise<{ dia: string }> }) {
  await soloAdmin();
  const dia = Number((await params).dia);
  if (!esDiaPanel(dia)) notFound();
  const puerta = await leerPuertaParaVistaPrevia(dia);
  return (
    <VistaPuerta
      dia={dia}
      puerta={puerta}
      ajustes={await leerAjustes()}
      volver={`/config/${dia}`}
      vistaPrevia
      secreta={dia === DIA_SECRETO}
      reto={puerta.reto ? retoPublico(puerta.reto) : undefined}
    />
  );
}
