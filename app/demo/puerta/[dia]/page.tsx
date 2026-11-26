import { notFound } from "next/navigation";
import { VistaPuerta } from "@/components/VistaPuerta";
import { leerAjustes } from "@/lib/almacen";
import { BASE_DEMO, leerPuertaDemo } from "@/lib/demo";
import { esDiaValido } from "@/lib/fechas";

export const dynamic = "force-dynamic";

export default async function PuertaDemo({ params }: { params: Promise<{ dia: string }> }) {
  const { dia: diaTxt } = await params;
  const dia = Number(diaTxt);
  if (!/^\d{1,2}$/.test(diaTxt) || !esDiaValido(dia)) notFound();
  const puerta = await leerPuertaDemo(dia);
  return <VistaPuerta dia={dia} puerta={puerta} ajustes={await leerAjustes()} volver={BASE_DEMO} base={BASE_DEMO} />;
}
