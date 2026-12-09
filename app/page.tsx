import { ApuntarVisita } from "@/components/ApuntarVisita";
import { Avisos } from "@/components/Avisos";
import { Calendario } from "@/components/Calendario";
import { EnlaceSecreto } from "@/components/EnlaceSecreto";
import { Racha } from "@/components/Racha";
import { clavePublicaAvisos } from "@/lib/avisos";
import { PantallaPin } from "@/components/PantallaPin";
import { leerAjustes, secretaDesbloqueada } from "@/lib/almacen";
import { ANIO, NOMBRE, ZONA } from "@/lib/config";
import { albumDisponible, aperturaPuerta, ahora, estadoPuerta, finCalendario } from "@/lib/fechas";
import { haySesion } from "@/lib/sesion";
import { leerExtras } from "@/lib/extras";
import { contestacionesPara, listarAperturas } from "@/lib/registro";
import { esAdmin } from "@/lib/admin";
import { fechaRacha } from "@/components/vistas";
import type { PuertaResumen } from "@/lib/tipos";

export const dynamic = "force-dynamic";

// Orden desordenado, como en un calendario de verdad. La 24 va grande.
const ORDEN = [7, 15, 2, 21, 11, 4, 18, 9, 24, 13, 1, 20, 6, 16, 10, 23, 3, 12, 19, 8, 14, 22, 5, 17];

export default async function Inicio() {
  if (!(await haySesion())) return <PantallaPin />;

  const [ajustes, secreta, extras, aperturas, contestaciones] = await Promise.all([
    leerAjustes(),
    secretaDesbloqueada(),
    leerExtras(false).catch(() => []),
    listarAperturas().catch(() => []),
    esAdmin()
      .then((admin) => contestacionesPara(admin ? "tu" : "ella"))
      .catch(() => []),
  ]);
  // Días en que ella abrió alguna puerta según el servidor, para que la racha cuente desde el principio
  // y no solo desde que este móvil empezó a apuntarlo.
  const diasRacha = [...new Set(aperturas.filter((a) => a.quien === "ella" && a.dia >= 1 && a.dia <= 24).map((a) => fechaRacha(a.t)))];
  const t = ahora();
  const terminado = t >= finCalendario();
  const puertas: PuertaResumen[] = ORDEN.map((dia) => ({
    dia,
    abierta: estadoPuerta(dia, t) === "abierta",
    apertura: aperturaPuerta(dia),
  }));

  return (
    <Calendario
      nombre={NOMBRE}
      puertas={puertas}
      ahoraServidor={t}
      terminado={terminado}
      obligarOrden={ajustes.obligarOrden}
      luces={ajustes.efectos.luces}
      nieve={ajustes.efectos.nieve}
      zona={ZONA}
      conVale={extras.filter((e) => e.vales.length).map((e) => e.dia)}
      conLugar={extras.filter((e) => e.lugar).map((e) => e.dia)}
      contestaciones={contestaciones.filter((c) => c.dia === 25 ? secreta : estadoPuerta(c.dia, t) === "abierta")}
      rincon={
        <>
          <Racha ahora={t} anio={ANIO} diasServidor={diasRacha} />
          {/* La puerta secreta solo existe en la página cuando está desbloqueada */}
          {secreta && <EnlaceSecreto />}
          {albumDisponible(t) && (
            <p>
              <a href="/album" className="boton boton-album">📸 Ver nuestro álbum</a>
            </p>
          )}
        </>
      }
      pie={
        <>
          <ApuntarVisita />
          <Avisos clavePublica={clavePublicaAvisos()} disponibles={puertas.filter((p) => p.abierta).map((p) => p.dia).sort((a, b) => a - b)} />
        </>
      }
    />
  );
}
