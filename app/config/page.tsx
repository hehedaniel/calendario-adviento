import { Plegables } from "@/components/panel/Plegables";
import { BORRADORES } from "@/lib/fechas";
import Link from "next/link";
import { PanelAjustes } from "@/components/panel/PanelAjustes";
import { PanelAvisos, PanelSecreta } from "@/components/panel/PanelExtras";
import { PanelIntentos } from "@/components/panel/PanelIntentos";
import { PanelCanjes } from "@/components/panel/PanelCanjes";
import { PanelRegistro } from "@/components/panel/PanelRegistro";
import { avisosConfigurados, contarSuscripciones } from "@/lib/avisos";
import { DIA_SECRETO } from "@/lib/secreta-dia";
import { soloAdmin, usaNube } from "@/lib/admin";
import { aperturaDe } from "@/lib/ajustes";
import { leerAjustesPanel, leerPuertaCruda, leerSecretaPanel, listarArchivos } from "@/lib/panel";

const ICONOS: Record<string, string> = {
  foto: "📷", fotos: "🖼️", carta: "💌", audio: "🎧", video: "🎬", vale: "🎟️", cancion: "🎵", texto: "📝", steam: "🎮",
};

export default async function PaginaConfig() {
  await soloAdmin();
  const ajustes = await leerAjustesPanel();
  const nube = usaNube();
  const [secreta, puertaSecreta, suscritos] = await Promise.all([
    leerSecretaPanel(),
    leerPuertaCruda(DIA_SECRETO),
    avisosConfigurados() ? contarSuscripciones().catch(() => 0) : 0,
  ]);
  const puertas = await Promise.all(
    Array.from({ length: 24 }, async (_, i) => {
      const dia = i + 1;
      const [p, archivos] = await Promise.all([leerPuertaCruda(dia), listarArchivos(dia)]);
      return { dia, p, archivos: archivos.length };
    }),
  );

  const preparados = await Promise.all(
    BORRADORES.map(async (dia) => {
      const [p, archivos] = await Promise.all([leerPuertaCruda(dia), listarArchivos(dia)]);
      return { dia, p, archivos: archivos.length };
    }),
  );

  return (
    <main className="panel-main">
      <header className="panel-cabecera">
        <h1>Configuración</h1>
        {nube ? (
          <p>Lo que cambies aquí se guarda en el almacén privado y se ve al momento, sin hacer push.</p>
        ) : (
          <p>
            Estás en local sin almacén en la nube: lo que cambies se guarda en <code>content/</code> y <code>ajustes.json</code>. Cuando
            esté listo, haz commit y push.
          </p>
        )}
        <Link href="/" className="panel-enlace">Ver el calendario →</Link>
        <p className="panel-enlaces-vista">
          Como lo verá ella, pero con todo (también lo que aún no ha abierto y los días preparados):{" "}
          <Link href="/config/mapa">🗺️ Mapa</Link> · <Link href="/config/pegatinas">⭐ Pegatinas</Link> · <Link href="/config/cartera">👛 Cartera</Link>
        </p>
      </header>

      <PanelAjustes inicial={ajustes} />
      <PanelRegistro />
      <PanelCanjes />
      <PanelIntentos />
      <PanelSecreta inicial={secreta} titulo={puertaSecreta?.titulo ?? null} />
      <PanelAvisos configurados={avisosConfigurados()} suscritos={suscritos} />

      <Plegables />
      <section className="panel-grupo" data-abierto>
      <h2 className="panel-h2">Días preparados</h2>
      <p className="panel-nota">
        Monta aquí los días sin decidir todavía en qué puerta van. Ella no ve nada de esto. Cuando lo tengas, dentro del día eliges «Ponerlo en una
        puerta» (si la puerta ya tenía algo, se intercambian).
      </p>
      <ul className="panel-lista">
        {preparados.map(({ dia, p, archivos }) => (
          <li key={dia}>
            <Link href={`/config/${dia}`} className={`panel-tarjeta ${p ? "" : "vacia"}`}>
              <span className="panel-dia">✎{dia - 30}</span>
              <span className="panel-info">
                <strong>{p?.titulo ?? "Vacío: toca para prepararlo"}</strong>
                {p && (
                  <span className="panel-tipos">
                    {p.bloques?.map((b, i) => <span key={i} title={b.tipo}>{ICONOS[b.tipo] ?? "•"}</span>)}
                    <span className="panel-meta">
                      {archivos} archivo{archivos === 1 ? "" : "s"}
                    </span>
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      </section>

      <section className="panel-grupo" data-abierto>
      <h2 className="panel-h2">Las 24 puertas</h2>
      <ul className="panel-lista">
        {puertas.map(({ dia, p, archivos }) => (
          <li key={dia}>
            <Link href={`/config/${dia}`} className={`panel-tarjeta ${p ? "" : "vacia"}`}>
              <span className="panel-dia">{dia}</span>
              <span className="panel-info">
                <strong>{p?.titulo ?? "Sin contenido"}</strong>
                <span className="panel-tipos">
                  {p?.bloques?.map((b, i) => <span key={i} title={b.tipo}>{ICONOS[b.tipo] ?? "•"}</span>)}
                  {p?.codigo && <span title="Con código">🔐</span>}
                  {p?.reto && <span title="Puerta sorpresa">🎁</span>}
                  {p?.lugar && <span title={`Mapa: ${p.lugar.nombre}`}>📍</span>}
                  {p?.pistaManana && <span title="Pista de mañana">🔮</span>}
                  <span className="panel-meta">
                    {archivos} archivo{archivos === 1 ? "" : "s"} · apertura: {aperturaDe(dia, p?.apertura)}
                    {!p?.apertura || p.apertura === "auto" ? " (auto)" : ""}
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      </section>
    </main>
  );
}
