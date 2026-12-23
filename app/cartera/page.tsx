import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Cartera } from "@/components/Extras";
import { soloLectura } from "@/lib/admin";
import { listarCanjes } from "@/lib/canjes";
import { leerExtras } from "@/lib/extras";
import { haySesion } from "@/lib/sesion";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tu cartera" };

export default async function PaginaCartera() {
  if (!(await haySesion())) redirect("/");
  const [extras, canjes] = await Promise.all([leerExtras(false), listarCanjes().catch(() => ({}))]);
  return <Cartera extras={extras} canjes={canjes} base="" soloLectura={soloLectura()} />;
}
