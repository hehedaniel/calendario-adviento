"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { COOKIE_ADMIN, claveCorrecta, panelDisponible, valorCookieAdmin } from "@/lib/admin";
import { esDiaValido } from "@/lib/fechas";
import { borrarArchivo, escribirAjustes, escribirPuerta } from "@/lib/panel";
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
  if (!esDiaValido(dia)) return { ok: false };
  const puerta = await escribirPuerta(dia, p);
  revalidatePath(`/config/${dia}`);
  return { ok: true, puerta };
}

export async function borrarArchivoAccion(dia: number, nombre: string) {
  if (!esDiaValido(dia)) return { ok: false };
  const r = await borrarArchivo(dia, nombre);
  revalidatePath(`/config/${dia}`);
  return r;
}
