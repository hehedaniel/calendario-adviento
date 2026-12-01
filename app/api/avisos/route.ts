import { timingSafeEqual, createHash } from "node:crypto";
import { enviarATodos, mensajeDeHoy } from "@/lib/avisos";
import { noEncontrado } from "@/lib/servirArchivo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SECRETO = (process.env.CRON_SECRET || "").trim();
const igual = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

// Lo llama Vercel cada mañana (vercel.json → crons) con "Authorization: Bearer CRON_SECRET".
export async function GET(req: Request) {
  if (SECRETO.length < 16 || !igual(req.headers.get("authorization") ?? "", `Bearer ${SECRETO}`)) return noEncontrado();
  const m = mensajeDeHoy();
  if (!m) return Response.json({ enviados: 0, motivo: "Hoy no se abre ninguna puerta" });
  return Response.json(await enviarATodos(m));
}
