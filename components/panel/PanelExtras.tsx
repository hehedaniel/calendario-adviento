"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { avisoPruebaAccion, borrarIntentosAccion, cambiarSecretaAccion } from "@/app/config/acciones";

export function PanelSecreta({ inicial, titulo }: { inicial: boolean; titulo: string | null }) {
  const [desbloqueada, setDesbloqueada] = useState(inicial);
  const [guardando, empezar] = useTransition();

  const cambiar = (v: boolean) =>
    empezar(async () => {
      const r = await cambiarSecretaAccion(v);
      if (r.ok) setDesbloqueada(r.desbloqueada);
    });

  return (
    <section className="panel-caja">
      <h2>✦ Puerta secreta {guardando && "…"}</h2>
      <p className="panel-nota">
        Una estrellita escondida en la esquina del calendario que lleva a una puerta extra. Mientras esté bloqueada no existe:
        ni la estrella, ni la página, ni sus fotos.
      </p>
      <p>
        Estado: <strong>{desbloqueada ? "🔓 Desbloqueada: ya la puede encontrar" : "🔒 Bloqueada: invisible"}</strong>
      </p>
      <div className="panel-secreta-botones">
        <Link href="/config/25" className="boton">
          Editar contenido{titulo ? ` («${titulo}»)` : ""}
        </Link>
        <button className="boton" onClick={() => cambiar(!desbloqueada)} disabled={guardando}>
          {desbloqueada ? "Volver a bloquearla" : "Desbloquearla"}
        </button>
      </div>
    </section>
  );
}

export function PanelAvisos({ configurados, suscritos }: { configurados: boolean; suscritos: number }) {
  const [msg, setMsg] = useState("");
  const [enviando, empezar] = useTransition();

  return (
    <section className="panel-caja">
      <h2>🔔 Aviso de cada mañana</h2>
      {configurados ? (
        <>
          <p className="panel-nota">
            Cada día a las 9:00 (más o menos) le llega «Tienes una puerta nueva 🎁» a los móviles apuntados. Móviles apuntados ahora:{" "}
            <strong>{suscritos}</strong>. En iPhone tiene que abrir el calendario desde la pantalla de inicio y tocar «Avisarme cada
            mañana» al final de la página.
          </p>
          <button
            className="boton"
            disabled={enviando || !suscritos}
            onClick={() =>
              empezar(async () => {
                const r = await avisoPruebaAccion();
                setMsg(`Enviado a ${r.enviados} móvil(es)${r.fallidos ? `, ${r.fallidos} fallido(s)` : ""}`);
              })
            }
          >
            Mandar un aviso de prueba
          </button>
          {msg && <p className="panel-ok">{msg}</p>}
        </>
      ) : (
        <p className="panel-nota">
          Desactivado: faltan las variables <code>VAPID_PUBLICA</code>, <code>VAPID_PRIVADA</code> y <code>CRON_SECRET</code> en
          Vercel (mira el README).
        </p>
      )}
    </section>
  );
}

export function BorrarIntentos() {
  const [borrando, empezar] = useTransition();
  const [seguro, setSeguro] = useState(false);
  return (
    <button
      className="boton"
      disabled={borrando}
      onClick={() => (seguro ? empezar(async () => void (await borrarIntentosAccion())) : setSeguro(true))}
    >
      {seguro ? "¿Seguro? Toca otra vez para borrar el registro" : "Borrar el registro"}
    </button>
  );
}
