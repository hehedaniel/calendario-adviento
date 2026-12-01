"use client";

import { useEffect, useRef, useState } from "react";

/*
 * Nieve de fondo en un canvas ligero.
 * - Si se inclina el móvil, el viento la empuja hacia ese lado (en iPhone hace falta dar permiso con un toque).
 * - Sin sensor (o sin permiso), se puede empujar arrastrando el dedo por la pantalla.
 * - Se puede apagar desde el final del calendario. Se para sola si la pestaña no se ve.
 */

export const CLAVE_NIEVE = "nieve"; // "off" = apagada
export const CLAVE_SENSOR = "nieve-sensor"; // "si" = ya dio permiso
export const EVENTO_NIEVE = "nieve-cambio";

type Copo = { x: number; y: number; r: number; vy: number; vx: number; fase: number };

const leer = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};

/** iPhone/iPad: el sensor de movimiento necesita permiso pedido con un toque. */
export const sensorPidePermiso = () =>
  typeof window !== "undefined" &&
  typeof (window.DeviceOrientationEvent as unknown as { requestPermission?: unknown })?.requestPermission === "function";

export function Nieve() {
  const [activa, setActiva] = useState(false);
  const [quieta, setQuieta] = useState(false);
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const actualizar = () => setActiva(leer(CLAVE_NIEVE) !== "off");
    actualizar();
    setQuieta(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    window.addEventListener(EVENTO_NIEVE, actualizar);
    return () => window.removeEventListener(EVENTO_NIEVE, actualizar);
  }, []);

  useEffect(() => {
    if (!activa || quieta) return;
    const c = lienzo.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    let ancho = 0;
    let alto = 0;
    let copos: Copo[] = [];
    let vientoInclinacion = 0;
    let vientoDedo = 0;
    let marco = 0;
    let antes = performance.now();
    let dedo: number | null = null;

    const nuevo = (arriba: boolean): Copo => ({
      x: Math.random() * ancho,
      y: arriba ? -10 : Math.random() * alto,
      r: 0.8 + Math.random() * 2.2,
      vy: 18 + Math.random() * 30,
      vx: 0,
      fase: Math.random() * Math.PI * 2,
    });

    const medir = () => {
      // A resolución normal: son puntitos borrosos y así cuesta 4 veces menos pintarlos en pantallas retina.
      const dpr = 1;
      ancho = window.innerWidth;
      alto = window.innerHeight;
      c.width = ancho * dpr;
      c.height = alto * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cuantos = Math.round(Math.min(90, Math.max(35, (ancho * alto) / 9000)));
      copos = Array.from({ length: cuantos }, () => nuevo(false));
    };

    const inclinar = (e: DeviceOrientationEvent) => {
      if (e.gamma == null) return;
      const angulo = (screen.orientation?.angle ?? 0) % 360;
      const g = angulo === 90 ? (e.beta ?? 0) : angulo === 270 ? -(e.beta ?? 0) : e.gamma;
      vientoInclinacion = Math.max(-45, Math.min(45, g)) * 2.6; // px/s
    };
    const conectarSensor = () => {
      window.removeEventListener("deviceorientation", inclinar);
      if (!sensorPidePermiso() || leer(CLAVE_SENSOR) === "si") window.addEventListener("deviceorientation", inclinar);
    };

    const mover = (e: PointerEvent) => {
      if (dedo !== null) vientoDedo = Math.max(-260, Math.min(260, vientoDedo + (e.clientX - dedo) * 6));
      dedo = e.clientX;
    };
    const soltar = () => {
      dedo = null;
    };

    const pintar = (ahora: number) => {
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      vientoDedo *= Math.pow(0.15, dt);
      const viento = vientoInclinacion + vientoDedo;
      ctx.clearRect(0, 0, ancho, alto);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      for (const k of copos) {
        k.fase += dt * 1.3;
        k.vx += (viento * (0.6 + k.r / 3) - k.vx) * Math.min(1, dt * 2.5);
        k.x += (k.vx + Math.sin(k.fase) * 10) * dt;
        k.y += k.vy * dt;
        if (k.y > alto + 10) Object.assign(k, nuevo(true));
        if (k.x > ancho + 10) k.x = -10;
        else if (k.x < -10) k.x = ancho + 10;
        ctx.moveTo(k.x + k.r, k.y);
        ctx.arc(k.x, k.y, k.r, 0, Math.PI * 2);
      }
      ctx.fill();
      marco = requestAnimationFrame(pintar);
    };

    const visibilidad = () => {
      cancelAnimationFrame(marco);
      if (!document.hidden) {
        antes = performance.now();
        marco = requestAnimationFrame(pintar);
      }
    };

    medir();
    conectarSensor();
    marco = requestAnimationFrame(pintar);
    window.addEventListener("resize", medir);
    window.addEventListener("pointermove", mover, { passive: true });
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    window.addEventListener(EVENTO_NIEVE, conectarSensor);
    document.addEventListener("visibilitychange", visibilidad);
    return () => {
      cancelAnimationFrame(marco);
      window.removeEventListener("resize", medir);
      window.removeEventListener("deviceorientation", inclinar);
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
      window.removeEventListener(EVENTO_NIEVE, conectarSensor);
      document.removeEventListener("visibilitychange", visibilidad);
    };
  }, [activa, quieta]);

  if (!activa) return null;
  // Con "reducir movimiento" se queda la nieve quieta de siempre, sin animación.
  if (quieta) return <div className="nieve" aria-hidden />;
  return <canvas ref={lienzo} className="nieve nieve-viva" aria-hidden />;
}

/** Botones discretos del final del calendario: apagar/encender la nieve y moverla con el móvil. */
export function ControlesNieve() {
  const [activa, setActiva] = useState(true);
  const [sensor, setSensor] = useState<"no-hace-falta" | "pedir" | "si" | "denegado">("no-hace-falta");

  useEffect(() => {
    setActiva(leer(CLAVE_NIEVE) !== "off");
    if (sensorPidePermiso()) setSensor(leer(CLAVE_SENSOR) === "si" ? "si" : "pedir");
  }, []);

  const guardar = (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
    window.dispatchEvent(new Event(EVENTO_NIEVE));
  };

  const pedirSensor = async () => {
    try {
      const r = await (DeviceOrientationEvent as unknown as { requestPermission: () => Promise<string> }).requestPermission();
      if (r === "granted") {
        guardar(CLAVE_SENSOR, "si");
        setSensor("si");
      } else setSensor("denegado");
    } catch {
      setSensor("denegado");
    }
  };

  return (
    <div className="controles-nieve">
      <button
        onClick={() => {
          guardar(CLAVE_NIEVE, activa ? "off" : "on");
          setActiva(!activa);
        }}
        aria-pressed={activa}
      >
        ❄ Nieve: {activa ? "sí" : "no"}
      </button>
      {activa && sensor === "pedir" && <button onClick={pedirSensor}>📱 Moverla inclinando el móvil</button>}
      {activa && sensor === "denegado" && <span>Sin permiso: muévela arrastrando el dedo</span>}
    </div>
  );
}
