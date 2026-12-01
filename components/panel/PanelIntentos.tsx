import { soloAdmin } from "@/lib/admin";
import { NOMBRE_DISPOSITIVO, horaBonita, listarIntentos, telegramConfigurado } from "@/lib/intentos";
import { BorrarIntentos } from "./PanelExtras";

/** Lista de veces que ha intentado abrir puertas antes de tiempo. Solo la ve el admin. */
export async function PanelIntentos() {
  await soloAdmin();
  const todos = await listarIntentos().catch(() => []);
  const tuyos = todos.filter((i) => i.quien === "tu").length;
  const intentos = todos.filter((i) => i.quien === "ella");
  const porPuerta = new Map<number, number>();
  for (const i of intentos) porPuerta.set(i.dia, (porPuerta.get(i.dia) ?? 0) + 1);
  const ranking = [...porPuerta.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <section className="panel-caja">
      <h2>🕵️ Intentos de abrir antes de tiempo</h2>
      <p className="panel-nota">
        Cada vez que toca una puerta que aún no toca, o entra por el enlace directo. Ella no ve nada de esto.{" "}
        {telegramConfigurado() ? "Te llegan también por Telegram." : "Para recibirlos por Telegram, pon TELEGRAM_TOKEN y TELEGRAM_CHAT_ID en Vercel."}
      </p>
      <p className="panel-nota">
        Los tuyos no cuentan: si un móvil tiene abierta la sesión de este panel, sus toques se marcan como tuyos y no te llega
        Telegram.{tuyos > 0 && ` (Tuyos apartados: ${tuyos}.)`} Junto a cada intento sale desde qué aparato fue, por si acaso.
      </p>
      {intentos.length === 0 && tuyos === 0 ? (
        <p>Ninguno todavía. Qué paciencia 😇</p>
      ) : intentos.length === 0 ? (
        <>
          <p>Ninguno de ella todavía. Qué paciencia 😇</p>
          <BorrarIntentos />
        </>
      ) : (
        <>
          <p>
            <strong>{intentos.length}</strong> intento{intentos.length === 1 ? "" : "s"} en total.{" "}
            {ranking.slice(0, 5).map(([d, n]) => `Puerta ${d}: ${n}`).join(" · ")}
          </p>
          <ul className="panel-intentos">
            {intentos.slice(0, 60).map((i) => (
              <li key={`${i.t}-${i.dia}`}>
                <span>{horaBonita(i.t)}</span> puerta <strong>{i.dia}</strong>
                {i.origen === "enlace" && " · por enlace directo"} · {NOMBRE_DISPOSITIVO[i.dispositivo]}
              </li>
            ))}
          </ul>
          {intentos.length > 60 && <p className="panel-nota">…y {intentos.length - 60} más antiguos.</p>}
          <BorrarIntentos />
        </>
      )}
    </section>
  );
}
