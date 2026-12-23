import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { SECRETO } from "./config";

/**
 * Panel de configuración:
 * - En desarrollo (npm run dev) está siempre abierto.
 * - En producción solo existe si hay ADMIN_CLAVE y un almacén Blob conectado,
 *   y hay que entrar con esa contraseña. Si falta algo, todo /config da 404.
 */
export const COOKIE_ADMIN = "admin";
const CLAVE = (process.env.ADMIN_CLAVE || "").trim();

export const enDesarrollo = () => process.env.NODE_ENV === "development";
// Vercel conecta el almacén Blob de dos formas: con BLOB_READ_WRITE_TOKEN (la clásica)
// o con BLOB_STORE_ID + OIDC (la nueva, sin token). La librería sabe usar las dos.
export const usaNube = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
/**
 * Sin almacén en producción la web es de solo lectura: todo sale del repo (content/ y public/medios/)
 * y lo que ella haga ya no se guarda en el servidor. SOLO_LECTURA=1 lo fuerza para probarlo en local.
 */
export const soloLectura = () => process.env.SOLO_LECTURA === "1" || (!usaNube() && !enDesarrollo());
export const panelDisponible = () => enDesarrollo() || (CLAVE.length >= 8 && usaNube());

const firma = () => createHmac("sha256", `${SECRETO}:admin:${CLAVE}`).update("panel-calendario").digest("hex");

function iguales(a: string, b: string) {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

export const claveCorrecta = (intento: string) => CLAVE.length >= 8 && iguales(intento.trim(), CLAVE);
export const valorCookieAdmin = () => firma();

export async function esAdmin(): Promise<boolean> {
  if (!panelDisponible()) return false;
  if (enDesarrollo()) return true;
  const v = (await cookies()).get(COOKIE_ADMIN)?.value;
  return !!v && iguales(v, firma());
}

/** Para páginas y acciones del panel: 404 si no eres admin. */
export async function soloAdmin(): Promise<void> {
  if (!(await esAdmin())) notFound();
}
