import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Album, type FotoAlbum } from "@/components/Album";
import { leerPuertaSinComprobar } from "@/lib/almacen";
import { NOMBRE } from "@/lib/config";
import { resolverPuerta } from "@/lib/contenido";
import { albumDisponible } from "@/lib/fechas";
import { haySesion } from "@/lib/sesion";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nuestro álbum" };

// A partir del 25 de diciembre: todas las fotos de las 24 puertas juntas, como un carrete.
export default async function PaginaAlbum() {
  if (!(await haySesion())) redirect("/");
  if (!albumDisponible()) notFound();

  const fotos: FotoAlbum[] = [];
  for (let dia = 1; dia <= 24; dia++) {
    const cruda = await leerPuertaSinComprobar(dia);
    if (!cruda) continue;
    const p = resolverPuerta(dia, cruda, "/api/media");
    for (const b of p.bloques) {
      if (b.tipo === "foto") fotos.push({ src: b.archivo, dia, titulo: p.titulo, pie: b.pie });
      if (b.tipo === "fotos") for (const src of b.archivos) fotos.push({ src, dia, titulo: p.titulo, pie: b.pie });
    }
  }
  return <Album fotos={fotos} nombre={NOMBRE} />;
}
