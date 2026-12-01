import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Pegatinas } from "@/components/Extras";
import { leerExtras } from "@/lib/extras";
import { haySesion } from "@/lib/sesion";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Álbum de pegatinas" };

export default async function PaginaPegatinas() {
  if (!(await haySesion())) redirect("/");
  return <Pegatinas extras={await leerExtras(false)} base="" />;
}
