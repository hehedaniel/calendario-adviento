"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EnLinea } from "./Formato";

export interface FotoAlbum {
  src: string;
  dia: number;
  titulo: string;
  pie?: string;
}

const giro = (i: number) => ((i * 37) % 9) - 4; // de -4 a 4 grados, siempre igual para cada foto

export function Album({ fotos, nombre }: { fotos: FotoAlbum[]; nombre: string }) {
  const [abierta, setAbierta] = useState<number | null>(null);

  useEffect(() => {
    if (abierta === null) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierta(null);
      if (e.key === "ArrowRight") setAbierta((a) => (a === null ? a : Math.min(fotos.length - 1, a + 1)));
      if (e.key === "ArrowLeft") setAbierta((a) => (a === null ? a : Math.max(0, a - 1)));
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [abierta, fotos.length]);

  const dias = new Set(fotos.map((f) => f.dia)).size;
  const actual = abierta !== null ? fotos[abierta] : null;

  return (
    <main className="album">
      <Link href="/" className="boton-volver arriba">
        ← Calendario
      </Link>
      <header className="album-cabecera">
        <p className="cabecera-para">Para {nombre}</p>
        <h1>Nuestro álbum</h1>
        <p>
          {fotos.length} foto{fotos.length === 1 ? "" : "s"} de {dias} puerta{dias === 1 ? "" : "s"} 📸
        </p>
      </header>

      {fotos.length === 0 ? (
        <p className="album-vacio">Aquí no hay fotos… todavía 😉</p>
      ) : (
        <div className="album-rejilla">
          {fotos.map((f, i) => (
            <button key={`${f.src}-${i}`} className="polaroid" style={{ rotate: `${giro(i)}deg` }} onClick={() => setAbierta(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.src} alt={(f.pie ?? f.titulo).replace(/[*_~=]/g, "")} loading="lazy" decoding="async" />
              <span className="polaroid-pie">
                <strong>{f.dia}</strong> · <EnLinea texto={f.pie ?? f.titulo} />
              </span>
            </button>
          ))}
        </div>
      )}

      {actual && abierta !== null && (
        <div className="album-visor" role="dialog" aria-label="Foto" onClick={() => setAbierta(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={actual.src} alt={(actual.pie ?? actual.titulo).replace(/[*_~=]/g, "")} onClick={(e) => e.stopPropagation()} />
          <p>
            Puerta {actual.dia} · <EnLinea texto={actual.pie ?? actual.titulo} />
          </p>
          <div className="album-visor-botones" onClick={(e) => e.stopPropagation()}>
            <button disabled={abierta === 0} onClick={() => setAbierta(abierta - 1)} aria-label="Anterior">
              ‹
            </button>
            <button onClick={() => setAbierta(null)} aria-label="Cerrar">
              ✕
            </button>
            <button disabled={abierta === fotos.length - 1} onClick={() => setAbierta(abierta + 1)} aria-label="Siguiente">
              ›
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
