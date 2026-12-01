"use client";

import { useEffect, useRef } from "react";

/*
 * Copos que salen donde se toca la pantalla y caen despacio hasta desaparecer.
 * El lienzo no recoge toques (pointer-events: none) y solo se anima mientras quedan copos.
 */

type Copo = { x: number; y: number; vx: number; vy: number; r: number; giro: number; vg: number; vida: number; dura: number; forma: boolean };

export function NieveToque() {
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = lienzo.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    let copos: Copo[] = [];
    let marco = 0;
    let antes = 0;
    let ancho = 0;
    let alto = 0;

    // El lienzo solo ocupa memoria mientras hay copos; el resto del tiempo mide 0×0.
    const medir = () => {
      if (!copos.length) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ancho = window.innerWidth;
      alto = window.innerHeight;
      c.width = ancho * dpr;
      c.height = alto * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const dibujarCopo = (k: Copo) => {
      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.rotate(k.giro);
      if (k.forma) {
        // Copo de seis brazos
        ctx.lineWidth = Math.max(1, k.r / 4);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -k.r);
          ctx.moveTo(0, -k.r * 0.55);
          ctx.lineTo(k.r * 0.28, -k.r * 0.8);
          ctx.moveTo(0, -k.r * 0.55);
          ctx.lineTo(-k.r * 0.28, -k.r * 0.8);
          ctx.rotate(Math.PI / 3);
        }
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, k.r / 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const pintar = (t: number) => {
      const dt = Math.min(0.05, (t - antes) / 1000);
      antes = t;
      ctx.clearRect(0, 0, ancho, alto);
      ctx.fillStyle = ctx.strokeStyle = "#fff";
      ctx.shadowColor = "rgba(0, 0, 0, 0.25)";
      ctx.shadowBlur = 3;
      for (const k of copos) {
        k.vida += dt;
        k.vx *= Math.pow(0.25, dt);
        k.vy += (40 - k.vy) * Math.min(1, dt * 1.6); // frena el estallido y se queda cayendo suave
        k.x += (k.vx + Math.sin(k.vida * 3 + k.giro) * 14) * dt;
        k.y += k.vy * dt;
        k.giro += k.vg * dt;
        ctx.globalAlpha = Math.max(0, 1 - k.vida / k.dura) * 0.95;
        dibujarCopo(k);
      }
      ctx.globalAlpha = 1;
      copos = copos.filter((k) => k.vida < k.dura && k.y < alto + 20);
      if (copos.length) marco = requestAnimationFrame(pintar);
      else {
        marco = 0;
        c.width = c.height = 0;
      }
    };

    const tocar = (e: PointerEvent) => {
      if (location.pathname.startsWith("/config")) return;
      const cuantos = 9 + Math.floor(Math.random() * 5);
      for (let i = 0; i < cuantos; i++) {
        const ang = (i / cuantos) * Math.PI * 2 + Math.random() * 0.5;
        const fuerza = 60 + Math.random() * 110;
        copos.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(ang) * fuerza,
          vy: Math.sin(ang) * fuerza - 50,
          r: 4 + Math.random() * 6,
          giro: Math.random() * Math.PI,
          vg: (Math.random() - 0.5) * 3,
          vida: 0,
          dura: 1.6 + Math.random() * 1.2,
          forma: Math.random() < 0.6,
        });
      }
      if (copos.length > 160) copos = copos.slice(-160);
      if (!c.width) medir();
      if (!marco) {
        antes = performance.now();
        marco = requestAnimationFrame(pintar);
      }
    };

    c.width = c.height = 0;
    window.addEventListener("resize", medir);
    window.addEventListener("pointerdown", tocar, { passive: true });
    return () => {
      cancelAnimationFrame(marco);
      window.removeEventListener("resize", medir);
      window.removeEventListener("pointerdown", tocar);
    };
  }, []);

  return <canvas ref={lienzo} className="nieve-toque" aria-hidden />;
}
