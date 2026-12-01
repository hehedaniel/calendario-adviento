import { soloAdmin } from "@/lib/admin";
import { horaBonita, listarIntentos, telegramConfigurado } from "@/lib/intentos";
import { BorrarIntentos } from "./PanelExtras";

/** Lista de veces que ha intentado abrir puertas antes de tiempo. Solo la ve el admin. */
export async function PanelIntentos() {
  await soloAdmin();
  const intentos = await listarIntentos().catch(() => []);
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
      {intentos.length === 0 ? (
        <p>Ninguno todavía. Qué paciencia 😇</p>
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
                {i.origen === "enlace" && " · por enlace directo"}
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
