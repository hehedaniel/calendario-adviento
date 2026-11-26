import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // El contenido vive fuera de /public y solo se lee en el servidor.
  // Aquí se le dice a Vercel que lo incluya en las funciones que lo necesitan.
  outputFileTracingIncludes: {
    "/api/media/[dia]/[archivo]": ["./content/**/*"],
    "/puerta/[dia]": ["./content/**/puerta.json"],
    "/config/media/[dia]/[archivo]": ["./content/**/*"],
    "/config/[dia]": ["./content/**/*"],
    "/config/[dia]/vista": ["./content/**/puerta.json"],
    "/config": ["./content/**/*"],
    "/demo/media/[dia]/[archivo]": ["./content-demo/**/*"],
    "/demo/puerta/[dia]": ["./content-demo/**/puerta.json"],
    "/demo/precarga/[dia]": ["./content-demo/**/puerta.json"],
    "/api/precarga/[dia]": ["./content/**/puerta.json"],
  },
  async headers() {
    return [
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
