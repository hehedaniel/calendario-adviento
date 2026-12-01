"use client";

import { useEffect, useState } from "react";
import type { PuertaResumen } from "@/lib/tipos";
import { Calendario } from "./Calendario";
import { PantallaPin } from "./PantallaPin";

const CLAVE_PIN = "demo-pin";

/** La demo pide PIN para que se vea igual que la de verdad, pero vale cualquier número. */
export function CalendarioDemo(props: {
  puertas: PuertaResumen[];
  ahoraServidor: number;
  obligarOrden: boolean;
  luces: boolean;
  nieve: boolean;
  conVale: number[];
  conLugar: number[];
}) {
  const [dentro, setDentro] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      setDentro(!!sessionStorage.getItem(CLAVE_PIN));
    } catch {
      setDentro(false);
    }
  }, []);

  if (dentro === null) return null;
  if (!dentro)
    return (
      <PantallaPin
        alEntrar={() => {
          try {
            sessionStorage.setItem(CLAVE_PIN, "1");
          } catch {}
          setDentro(true);
        }}
      />
    );

  return <Calendario {...props} nombre="ti" terminado={false} base="/demo" etiqueta="Versión de prueba" reiniciable />;
}
