import { notFound, redirect } from "next/navigation";
import { RespuestaPuerta } from "@/components/RespuestaPuerta";
import { VistaPuerta } from "@/components/VistaPuerta";
import { leerAjustes } from "@/lib/almacen";
import { leerPuertaSecreta } from "@/lib/contenido";
import { retoPublico, retoSuperado } from "@/lib/reto";
import { DIA_SECRETO } from "@/lib/secreta-dia";
import { haySesion } from "@/lib/sesion";
import { esAdmin, soloLectura } from "@/lib/admin";
import { hiloDePuerta } from "@/lib/registro";

export const dynamic = "force-dynamic";

// Mientras esté bloqueada, esta página da el mismo 404 que cualquier dirección que no existe.
export default async function PuertaSecreta() {
  if (!(await haySesion())) redirect("/");
  const puerta = await leerPuertaSecreta();
  if (!puerta) notFound();
  const ajustes = await leerAjustes();
  if (puerta.reto && !(await retoSuperado(DIA_SECRETO, false))) {
    return <VistaPuerta dia={DIA_SECRETO} puerta={{ titulo: "", bloques: [] }} reto={retoPublico(puerta.reto)} ajustes={ajustes} secreta />;
  }
  const hilo = await hiloDePuerta(DIA_SECRETO, (await esAdmin()) ? "tu" : "ella").catch(() => []);
  return <VistaPuerta dia={DIA_SECRETO} puerta={puerta} ajustes={ajustes} secreta pie={<RespuestaPuerta dia={DIA_SECRETO} hilo={hilo} soloLectura={soloLectura()} />} />;
}
