import { soloAdmin } from "@/lib/admin";
import { leerPuertaSinComprobar } from "@/lib/almacen";
import { listarCanjes } from "@/lib/canjes";
import { horaBonita } from "@/lib/intentos";
import { BotonDevolver } from "./BotonDevolver";

/** Vales que ha canjeado desde su cartera. Solo para ti. */
export async function PanelCanjes() {
  await soloAdmin();
  const canjes = await listarCanjes().catch(() => ({}) as Record<string, number>);
  const filas = await Promise.all(
    Object.entries(canjes)
      .sort((a, b) => b[1] - a[1])
      .map(async ([clave, t]) => {
        const [dd, i] = clave.split("-").map(Number);
        const b = (await leerPuertaSinComprobar(dd))?.bloques?.[i];
        return { clave, t, dia: dd, texto: b?.tipo === "vale" ? b.texto : "(vale que ya no existe)" };
      }),
  );
  return (
    <section className="panel-caja">
      <h2>👛 Vales canjeados</h2>
      <p className="panel-nota">Los vales que pones en las puertas se le guardan en su cartera. Cuando canjea uno te llega por Telegram (si lo tienes puesto) y sale aquí. «Devolver» se lo deja como nuevo.</p>
      {filas.length === 0 ? (
        <p>Todavía no ha canjeado ninguno.</p>
      ) : (
        <ul className="panel-intentos">
          {filas.map((f) => (
            <li key={f.clave}>
              <strong>{f.texto}</strong> <span>· puerta {f.dia} · {horaBonita(f.t)}</span> <BotonDevolver clave={f.clave} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
