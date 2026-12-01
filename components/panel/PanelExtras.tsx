"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { EstadoSecreta } from "@/lib/almacen";
import { avisoPruebaAccion, borrarIntentosAccion, cambiarSecretaAccion } from "@/app/config/acciones";

export function PanelSecreta({ inicial, titulo }: { inicial: EstadoSecreta; titulo: string | null }) {
  const [estado, setEstado] = useState(inicial);
  const [pistaDia, setPistaDia] = useState(inicial.pista?.dia ?? 0);
  const [pistaTexto, setPistaTexto] = useState(inicial.pista?.texto ?? "");
  const [msg, setMsg] = useState("");
  const [guardando, empezar] = useTransition();
  const desbloqueada = estado.desbloqueada;

  const guardar = (e: EstadoSecreta, aviso: string) =>
    empezar(async () => {
      const r = await cambiarSecretaAccion(e);
      if (r.ok) {
        setEstado(r.estado);
        setMsg(aviso);
        setTimeout(() => setMsg(""), 2000);
      }
    });
  const pistaActual = (): EstadoSecreta["pista"] => (pistaDia && pistaTexto.trim() ? { dia: pistaDia, texto: pistaTexto } : undefined);

  return (
    <section className="panel-caja">
      <h2>✦ Puerta secreta {guardando ? "…" : msg && <span className="panel-ok">{msg}</span>}</h2>
      <p className="panel-nota">
        Una estrellita escondida en la esquina del calendario que lleva a una puerta extra. Mientras esté bloqueada no existe:
        ni la estrella, ni la página, ni sus fotos, ni la pista.
      </p>
      <p>
        Estado: <strong>{desbloqueada ? "🔓 Desbloqueada: ya la puede encontrar" : "🔒 Bloqueada: invisible"}</strong>
      </p>
      <div className="panel-secreta-botones">
        <Link href="/config/25" className="boton">
          Editar contenido{titulo ? ` («${titulo}»)` : ""}
        </Link>
        <button
          className="boton"
          onClick={() => guardar({ desbloqueada: !desbloqueada, pista: pistaActual() }, desbloqueada ? "Bloqueada ✓" : "Desbloqueada ✓")}
          disabled={guardando}
        >
          {desbloqueada ? "Volver a bloquearla" : "Desbloquearla"}
        </button>
      </div>

      <p className="panel-etq">Pista para encontrarla (opcional)</p>
      <p className="panel-nota">Sale al final de la puerta que elijas, solo mientras la secreta esté desbloqueada.</p>
      <label className="panel-campo">
        En la puerta
        <select value={pistaDia} onChange={(e) => setPistaDia(Number(e.target.value))}>
          <option value={0}>Sin pista</option>
          {Array.from({ length: 24 }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
      </label>
      <label className="panel-campo">
        Texto de la pista
        <input
          value={pistaTexto}
          maxLength={300}
          onChange={(e) => setPistaTexto(e.target.value)}
          placeholder="Algo brilla en una esquina del calendario… ✦"
        />
      </label>
      <button className="boton" disabled={guardando} onClick={() => guardar({ desbloqueada, pista: pistaActual() }, "Pista guardada ✓")}>
        Guardar pista
      </button>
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
