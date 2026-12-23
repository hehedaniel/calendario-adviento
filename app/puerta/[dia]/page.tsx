import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { headers } from "next/headers";
import { esAdmin, soloLectura } from "@/lib/admin";
import { dispositivoDe, registrarIntento } from "@/lib/intentos";
import { CuentaAtras } from "@/components/CuentaAtras";
import { VistaPuerta } from "@/components/VistaPuerta";
import { leerAjustes, leerEstadoSecreta } from "@/lib/almacen";
import { PistaSecreta } from "@/components/PistaSecreta";
import { RespuestaPuerta } from "@/components/RespuestaPuerta";
import { leerPuertaSiAbierta } from "@/lib/contenido";
import { aperturaPuerta, ahora, esDiaValido, estadoPuerta } from "@/lib/fechas";
import { haySesion } from "@/lib/sesion";
import { hiloDePuerta } from "@/lib/registro";
import { retoPublico, retoSuperado } from "@/lib/reto";
import { faltaCodigo, sinCodigo } from "@/lib/codigo";
import { CodigoPuerta } from "@/components/CodigoPuerta";

export const dynamic = "force-dynamic";

export default async function PaginaPuerta({ params }: { params: Promise<{ dia: string }> }) {
  if (!(await haySesion())) redirect("/");
  const { dia: diaTxt } = await params;
  const dia = Number(diaTxt);
  if (!/^\d{1,2}$/.test(diaTxt) || !esDiaValido(dia)) notFound();

  const puerta = await leerPuertaSiAbierta(dia);

  if (!puerta) {
    const terminado = estadoPuerta(dia) === "terminado";
    // Ha entrado por el enlace a una puerta que aún no toca: se apunta (y avisa por Telegram si está puesto).
    if (!terminado) {
      const quien = (await esAdmin()) ? "tu" : "ella";
      const dispositivo = dispositivoDe((await headers()).get("user-agent"));
      after(() => registrarIntento(dia, "enlace", ahora(), quien, dispositivo).catch((e) => console.error("No se pudo apuntar el intento", e)));
    }
    return (
      <main className="pagina-cerrada">
        <div className="candado" aria-hidden>🔒</div>
        <h1>Puerta {dia}</h1>
        {terminado ? (
          <p>El calendario ya terminó. ¡Feliz año!</p>
        ) : (
          <>
            <p>Todavía no toca… se abre en</p>
            <CuentaAtras objetivo={aperturaPuerta(dia)} ahoraServidor={ahora()} recargar />
          </>
        )}
        <Link href="/" className="boton-volver">
          ← Volver al calendario
        </Link>
      </main>
    );
  }

  // Ya toca, pero necesita el código: no viaja nada de la puerta.
  if (await faltaCodigo(dia, puerta)) return <CodigoPuerta dia={dia} />;

  // Puerta sorpresa sin superar: solo viaja la pregunta, ni el contenido ni la respuesta.
  if (puerta.reto && !(await retoSuperado(dia, false))) {
    return <VistaPuerta dia={dia} puerta={{ titulo: "", bloques: [] }} reto={retoPublico(puerta.reto)} ajustes={await leerAjustes()} />;
  }
  const [secreta, hilo] = await Promise.all([
    leerEstadoSecreta(),
    esAdmin().then((admin) => hiloDePuerta(dia, admin ? "tu" : "ella")).catch(() => []),
  ]);
  const pie = (
    <>
      {secreta.desbloqueada && secreta.pista?.dia === dia && <PistaSecreta texto={secreta.pista.texto} />}
      <RespuestaPuerta dia={dia} hilo={hilo} soloLectura={soloLectura()} />
    </>
  );
  return <VistaPuerta dia={dia} puerta={sinCodigo(puerta)} ajustes={await leerAjustes()} pie={pie} />;
}
