"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { devolverValeAccion } from "@/app/cartera-acciones";

export function BotonDevolver({ clave }: { clave: string }) {
  const router = useRouter();
  const [enCurso, empezar] = useTransition();
  return (
    <button
      className="panel-mini"
      disabled={enCurso}
      onClick={() =>
        empezar(async () => {
          await devolverValeAccion(clave);
          router.refresh();
        })
      }
    >
      {enCurso ? "…" : "Devolver"}
    </button>
  );
}
