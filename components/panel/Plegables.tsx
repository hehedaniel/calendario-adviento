"use client";

import { useEffect } from "react";

/**
 * Hace plegables los apartados del panel: tocando el título se cierran o se abren, como en Word.
 * Cada apartado recuerda en este navegador cómo lo dejaste. Por defecto salen cerrados,
 * menos los que llevan data-abierto (los días preparados y las 24 puertas).
 */
export function Plegables() {
  useEffect(() => {
    const limpiezas: (() => void)[] = [];
    document.querySelectorAll<HTMLElement>(".panel-main > .panel-caja, .panel-main > .panel-grupo").forEach((caja) => {
      const titulo = caja.firstElementChild;
      if (!(titulo instanceof HTMLHeadingElement)) return;
      const clave = `plegado:${(titulo.firstChild?.textContent ?? titulo.textContent ?? "").trim()}`;
      const guardado = localStorage.getItem(clave);
      const plegar = (si: boolean) => {
        caja.dataset.plegada = si ? "1" : "0";
        titulo.setAttribute("aria-expanded", String(!si));
      };
      plegar(guardado === null ? !("abierto" in caja.dataset) : guardado === "1");
      titulo.classList.add("panel-plegable");
      titulo.setAttribute("role", "button");
      titulo.tabIndex = 0;
      const alternar = () => {
        const si = caja.dataset.plegada !== "1";
        plegar(si);
        localStorage.setItem(clave, si ? "1" : "0");
      };
      const tecla = (e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), alternar());
      titulo.addEventListener("click", alternar);
      titulo.addEventListener("keydown", tecla);
      limpiezas.push(() => {
        titulo.removeEventListener("click", alternar);
        titulo.removeEventListener("keydown", tecla);
      });
    });
    return () => limpiezas.forEach((f) => f());
  }, []);
  return null;
}
