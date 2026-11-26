import { notFound } from "next/navigation";
import { VistaPuerta } from "@/components/VistaPuerta";
import { leerAjustes } from "@/lib/almacen";
import { BASE_DEMO, leerPuertaDemo } from "@/lib/demo";
import { esDiaValido } from "@/lib/fechas";
import { retoPublico, retoSuperado } from "@/lib/reto";

export const dynamic = "force-dynamic";

export default async function PuertaDemo({ params }: { params: Promise<{ dia: string }> }) {
  const { dia: diaTxt } = await params;
  const dia = Number(diaTxt);
  if (!/^\d{1,2}$/.test(diaTxt) || !esDiaValido(dia)) notFound();
  const puerta = await leerPuertaDemo(dia);
  const ajustes = await leerAjustes();
  if (puerta.reto && !(await retoSuperado(dia, true))) {
    return <VistaPuerta dia={dia} puerta={{ titulo: "", bloques: [] }} reto={retoPublico(puerta.reto)} ajustes={ajustes} volver={BASE_DEMO} base={BASE_DEMO} />;
  }
  return <VistaPuerta dia={dia} puerta={puerta} ajustes={ajustes} volver={BASE_DEMO} base={BASE_DEMO} />;
}
