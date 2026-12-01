import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MapaRecuerdos } from "@/components/Extras";
import { leerExtras } from "@/lib/extras";
import { haySesion } from "@/lib/sesion";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mapa de recuerdos" };

export default async function PaginaMapa() {
  if (!(await haySesion())) redirect("/");
  return <MapaRecuerdos extras={await leerExtras(false)} base="" />;
}
