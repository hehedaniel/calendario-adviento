import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // El contenido vive fuera de /public y solo se lee en el servidor.
  // Aquí se le dice a Vercel que lo incluya en las funciones que lo necesitan.
  outputFileTracingIncludes: {
    "/api/media/[dia]/[archivo]": ["./content/**/*"],
    "/": ["./content/secreta.json", "./content/**/puerta.json", "./content/_registro/**/*"],
    "/puerta/[dia]": ["./content/**/puerta.json", "./content/secreta.json", "./content/_registro/**/*"],
    "/album": ["./content/**/puerta.json"],
    "/cartera": ["./content/**/puerta.json", "./content/_registro/**/*"],
    "/mapa": ["./content/**/puerta.json"],
    "/pegatinas": ["./content/**/puerta.json"],
    "/demo/cartera": ["./content-demo/**/puerta.json"],
    "/demo": ["./content-demo/**/puerta.json"],
    "/demo/mapa": ["./content-demo/**/puerta.json"],
    "/demo/pegatinas": ["./content-demo/**/puerta.json"],
    "/secreta": ["./content/25/puerta.json", "./content/secreta.json", "./content/_registro/**/*"],
    "/config/media/[dia]/[archivo]": ["./content/**/*"],
    "/config/[dia]": ["./content/**/*"],
    "/config/[dia]/vista": ["./content/**/puerta.json"],
    "/config": ["./content/**/*"],
    "/config/cartera": ["./content/**/puerta.json", "./content/_registro/**/*"],
    "/config/mapa": ["./content/**/puerta.json"],
    "/config/pegatinas": ["./content/**/puerta.json"],
        "/demo/media/[dia]/[archivo]": ["./content-demo/**/*"],
    "/demo/puerta/[dia]": ["./content-demo/**/puerta.json"],
    "/demo/precarga/[dia]": ["./content-demo/**/puerta.json"],
    "/api/precarga/[dia]": ["./content/**/puerta.json"],
  },
  async headers() {
    return [
      {
        // El service worker de los avisos: que el móvil coja siempre la última versión.
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default config;
