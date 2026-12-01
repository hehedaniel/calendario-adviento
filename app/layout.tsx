import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito } from "next/font/google";
import { Nieve } from "@/components/Nieve";
import { NieveToque } from "@/components/NieveToque";
import { SCRIPT_TEMA } from "@/lib/tema";
import { leerAjustes } from "@/lib/almacen";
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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const ajustes = await leerAjustes();
  return (
    <html lang="es" data-tema={ajustes.tema} className={`${titulos.variable} ${cuerpo.variable}`} suppressHydrationWarning>
      <head>
        {/* El tema que ella haya elegido en su móvil (si eligió alguno) */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body>
        {ajustes.efectos.nieve && <Nieve />}
        {children}
        <NieveToque />
      </body>
    </html>
  );
}
