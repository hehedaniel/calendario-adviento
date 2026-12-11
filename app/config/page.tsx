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
  foto: "📷", fotos: "🖼️", carta: "💌", audio: "🎧", video: "🎬", vale: "🎟️", cancion: "🎵", texto: "📝",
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
      </header>

      <PanelAjustes inicial={ajustes} />
      <PanelRegistro />
      <PanelCanjes />
      <PanelIntentos />
      <PanelSecreta inicial={secreta} titulo={puertaSecreta?.titulo ?? null} />
      <PanelAvisos configurados={avisosConfigurados()} suscritos={suscritos} />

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
    </main>
  );
}
