"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_SESION, pinActivado, pinCorrecto, valorCookie } from "@/lib/sesion";

export async function entrar(_prev: { error?: string } | undefined, datos: FormData) {
  if (!pinActivado()) redirect("/");
  const intento = String(datos.get("pin") ?? "");
  if (!pinCorrecto(intento)) {
    await new Promise((r) => setTimeout(r, 800)); // frena a quien pruebe PINs a lo loco
    return { error: "Ese no es… prueba otra vez" };
  }
  (await cookies()).set(COOKIE_SESION, valorCookie(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
  redirect("/");
}
