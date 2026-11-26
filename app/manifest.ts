import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Calendario de adviento",
    short_name: "Adviento",
    description: "24 puertas, una cada día hasta Nochebuena.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#3d0e15",
    theme_color: "#5b1520",
    lang: "es",
    icons: [
      { src: "/icons/icono-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icono-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icono-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
