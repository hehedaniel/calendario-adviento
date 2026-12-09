import { soloAdmin } from "@/lib/admin";
import { ZONA } from "@/lib/config";
import { horaBonita } from "@/lib/intentos";
import { NOMBRE_DISPOSITIVO } from "@/lib/intentos";
import { leerContestaciones, listarAperturas, listarRespuestas, listarVisitas } from "@/lib/registro";
import { ContestarNotita } from "./ContestarNotita";

const nombre = (dia: number) => (dia === 25 ? "✦" : String(dia));

/** Minutos desde medianoche (hora de España) de un instante. */
function minutosDelDia(t: number): number {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(t));
  const v = (k: string) => Number(p.find((x) => x.type === k)?.value ?? 0);
  return v("hour") * 60 + v("minute");
}
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.round(m % 60)).padStart(2, "0")}`;

/** Cuándo abre cada puerta y lo que te responde. Solo para ti. */
export async function PanelRegistro() {
  await soloAdmin();
  const [aperturas, respuestas, todasVisitas, contestaciones] = await Promise.all([
    listarAperturas().catch(() => []),
    listarRespuestas().catch(() => []),
    listarVisitas().catch(() => []),
    leerContestaciones().catch(() => new Map<string, { texto: string }>()),
  ]);
  const visitas = todasVisitas.filter((v) => v.quien === "ella");
  const entradas = visitas.filter((v) => v.dia === 0).length;

  // Por puerta, la primera vez que la abrió ella (en cualquier aparato).
  const primera = new Map<number, number>();
  for (const a of aperturas) if (a.quien === "ella" && !primera.has(a.dia)) primera.set(a.dia, a.t);
  const filas = [...primera.entries()].sort((a, b) => a[0] - b[0]);
  const media = filas.length ? filas.reduce((s, [, t]) => s + minutosDelDia(t), 0) / filas.length : null;
  const deElla = respuestas.filter((r) => r.quien === "ella");

  return (
    <>
      <section className="panel-caja">
        <h2>🎁 Cuándo abre cada puerta</h2>
        <p className="panel-nota">La primera vez que abre cada una. También te llega por Telegram si lo tienes puesto. Las tuyas no cuentan.</p>
        {filas.length === 0 ? (
          <p>Todavía no ha abierto ninguna.</p>
        ) : (
          <>
            {media !== null && (
              <p>
                Suele abrirlas sobre las <strong>{hhmm(media)}</strong>.
              </p>
            )}
            <ul className="panel-intentos">
              {filas.map(([dia, t]) => (
                <li key={dia}>
                  Puerta <strong>{nombre(dia)}</strong> <span>· {horaBonita(t)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="panel-caja">
        <h2>👋 Cuándo entra</h2>
        <p className="panel-nota">
          Cada vez que entra al calendario (al abrirlo o al volver a la app) y cada vez que vuelve a mirar una puerta ya abierta.
        </p>
        {visitas.length === 0 ? (
          <p>Todavía no ha entrado.</p>
        ) : (
          <>
            <p>
              Ha entrado <strong>{entradas}</strong> {entradas === 1 ? "vez" : "veces"} al calendario.
            </p>
            <ul className="panel-intentos">
              {visitas.slice(0, 80).map((v) => (
                <li key={`${v.t}-${v.dia}`}>
                  <span>{horaBonita(v.t)}</span> {v.dia === 0 ? "entró al calendario" : <>volvió a mirar la puerta <strong>{nombre(v.dia)}</strong></>}{" "}
                  · {NOMBRE_DISPOSITIVO[v.dispositivo]}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="panel-caja">
        <h2>💌 Lo que te responde</h2>
        <p className="panel-nota">
          Las reacciones y notitas que te deja al final de cada puerta. Si le contestas, lo verá en esa puerta y en el calendario le saldrá un
          💌 en ella hasta que lo lea.
        </p>
        {deElla.length === 0 ? (
          <p>Nada todavía.</p>
        ) : (
          <ul className="panel-respuestas">
            {deElla.map((r) => (
              <li key={r.id}>
                <span className="panel-respuesta-meta">
                  Puerta {nombre(r.dia)} · {horaBonita(r.t)}
                </span>
                <span className="panel-respuesta-texto">
                  {r.reaccion && <span className="panel-respuesta-emoji">{r.reaccion}</span>}
                  {r.nota}
                </span>
                <ContestarNotita id={r.id} inicial={contestaciones.get(r.id)?.texto ?? ""} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
