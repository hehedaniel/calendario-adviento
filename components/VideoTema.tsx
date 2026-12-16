"use client";

import { useEffect, useState } from "react";
import type { Tema } from "@/lib/tipos";

/** Vídeo que, si tiene una versión para el diseño que ella usa, enseña esa. */
export function VideoTema({ archivo, porTema, poster }: { archivo?: string; porTema?: Partial<Record<Tema, string>>; poster?: string }) {
  const [src, setSrc] = useState(archivo);
  useEffect(() => {
    const tema = document.documentElement.dataset.tema as Tema | undefined;
    setSrc((tema && porTema?.[tema]) || archivo);
  }, [archivo, porTema]);
  return <video key={src} controls playsInline preload="metadata" poster={poster} src={src} />;
}
