"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { olvidarListado } from "@/lib/listado";
import { redirect } from "next/navigation";
import { COOKIE_ADMIN, claveCorrecta, panelDisponible, soloAdmin, valorCookieAdmin } from "@/lib/admin";
import { esDiaPanel } from "@/lib/fechas";
import { enviarATodos, puertasDisponibles } from "@/lib/avisos";
import { borrarArchivo, escribirAjustes, escribirPuerta, escribirSecreta, intercambiar } from "@/lib/panel";
import type { EstadoSecreta } from "@/lib/almacen";
import type { Ajustes, Puerta } from "@/lib/tipos";

// Todas las acciones del panel comprueban por dentro que eres admin (lib/panel.ts → soloAdmin).

export async function entrarAdmin(_prev: { error?: string } | undefined, datos: FormData) {
  if (!panelDisponible()) redirect("/");
  if (!claveCorrecta(String(datos.get("clave") ?? ""))) {
    await new Promise((r) => setTimeout(r, 1000));
    return { error: "Contraseña incorrecta" };
  }
  (await cookies()).set(COOKIE_ADMIN, valorCookieAdmin(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/config");
}

export async function guardarAjustesAccion(a: Ajustes) {
  await escribirAjustes(a);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function guardarPuertaAccion(dia: number, p: Puerta) {
  if (!esDiaPanel(dia)) return { ok: false };
  const puerta = await escribirPuerta(dia, p);
  // Puede venir de subir archivos nuevos: que el resumen del panel los cuente.
  olvidarListado("puertas/");
  revalidatePath(`/config/${dia}`);
  return { ok: true, puerta };
}

export async function borrarArchivoAccion(dia: number, nombre: string) {
  if (!esDiaPanel(dia)) return { ok: false };
  const r = await borrarArchivo(dia, nombre);
  revalidatePath(`/config/${dia}`);
  return r;
}

export async function cambiarSecretaAccion(e: EstadoSecreta) {
  const guardado = await escribirSecreta(e);
  revalidatePath("/", "layout");
  return { ok: true, estado: guardado };
}

export async function avisoPruebaAccion() {
  await soloAdmin();
  return enviarATodos({ titulo: "Prueba 🔔", cuerpo: "Si ves esto, los avisos de la mañana funcionan", disponibles: puertasDisponibles() });
}

export async function borrarIntentosAccion() {
  await soloAdmin();
  const { borrarIntentos } = await import("@/lib/intentos");
  await borrarIntentos();
  revalidatePath("/config");
  return { ok: true };
}

export async function contestarAccion(id: string, texto: string) {
  await soloAdmin();
  const { ID_RESPUESTA, contestar } = await import("@/lib/registro");
  const { ahora } = await import("@/lib/fechas");
  if (!ID_RESPUESTA.test(String(id))) return { ok: false };
  const limpio = String(texto ?? "").trim().slice(0, 1000);
  try {
    await contestar(id, limpio, ahora());
  } catch (e) {
    console.error("No se pudo guardar la contestación", e);
    return { ok: false };
  }
  revalidatePath("/config");
  return { ok: true, texto: limpio };
}

export async function intercambiarAccion(a: number, b: number) {
  try {
    const r = await intercambiar(Number(a), Number(b));
    revalidatePath("/config", "layout");
    return r;
  } catch (e) {
    console.error("No se pudo mover el día", e);
    return { ok: false, error: "No se ha podido mover. Prueba otra vez." };
  }
}
