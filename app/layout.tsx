import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito } from "next/font/google";
import { cookies } from "next/headers";
import { SelectorTema } from "@/components/SelectorTema";
import { leerAjustes } from "@/lib/almacen";
import { TEMAS, type Tema } from "@/lib/tipos";
import "./globals.css";

const titulos = Fraunces({ subsets: ["latin"], variable: "--fuente-titulos", axes: ["SOFT", "WONK", "opsz"] });
const cuerpo = Nunito({ subsets: ["latin"], variable: "--fuente-cuerpo" });

export const metadata: Metadata = {
  title: "Calendario de adviento",
  description: "24 puertas, una cada día hasta Nochebuena.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Adviento", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#5b1520",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const enDesarrollo = process.env.NODE_ENV === "development";

async function temaActual(tema: Tema): Promise<Tema> {
  if (enDesarrollo) {
    const prueba = (await cookies()).get("tema-prueba")?.value as Tema | undefined;
    if (prueba && TEMAS.includes(prueba)) return prueba;
  }
  return tema;
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const ajustes = await leerAjustes();
  const tema = await temaActual(ajustes.tema);
  return (
    <html lang="es" data-tema={tema} className={`${titulos.variable} ${cuerpo.variable}`}>
      <body>
        {ajustes.efectos.nieve && <div className="nieve" aria-hidden />}
        {children}
        {enDesarrollo && <SelectorTema actual={tema} />}
      </body>
    </html>
  );
}
