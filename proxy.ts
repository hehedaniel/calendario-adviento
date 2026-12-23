import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

// En solo lectura las fotos y vídeos son archivos estáticos (public/medios/). Esto hace que, igual que
// la ruta de medios normal, solo se puedan ver con la sesión del PIN: sin ella, el mismo 404 de siempre.
// Misma firma que lib/sesion.ts (aquí no se puede usar cookies() de next/headers).
const PIN = (process.env.PIN || "").trim();
const SECRETO = process.env.SECRETO_SESION || "";
const firma = () => createHmac("sha256", `${SECRETO}:${PIN}`).update("calendario-adviento").digest("hex");
const iguales = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function proxy(req: NextRequest) {
  if (!PIN) return NextResponse.next();
  const valor = req.cookies.get("sesion")?.value;
  if (valor && iguales(valor, firma())) return NextResponse.next();
  return new NextResponse("No encontrado", { status: 404, headers: { "Cache-Control": "no-store" } });
}

export const config = { matcher: "/medios/:path*" };
