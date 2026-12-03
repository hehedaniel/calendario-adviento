import { Fragment, type ReactNode } from "react";

/*
 * Formato sencillo para los textos de las puertas (sin HTML, así no se puede colar nada raro):
 *   **negrita**   *cursiva*   ~~tachado~~   ==resaltado==
 *   Un salto de línea es un salto de línea; una línea en blanco separa párrafos.
 *   Las líneas que empiezan por "> " salen como cita (ideal para trozos de canciones).
 */

const MARCAS: [string, "strong" | "em" | "s" | "mark"][] = [
  ["**", "strong"],
  ["~~", "s"],
  ["==", "mark"],
  ["*", "em"],
  ["_", "em"],
];

/** Negrita, cursiva, tachado y resaltado dentro de una línea. Se pueden anidar. */
export function EnLinea({ texto }: { texto: string }) {
  return <>{trozos(texto, "f")}</>;
}

function trozos(t: string, k: string): ReactNode[] {
  let mejor: { i: number; fin: number; m: string; tag: (typeof MARCAS)[number][1] } | null = null;
  for (const [m, tag] of MARCAS) {
    let i = t.indexOf(m);
    while (i >= 0) {
      // Cursiva de un solo símbolo: que no sea media marca de "**" ni un guion bajo dentro de una palabra.
      const suelto = m.length === 1 && t[i + 1] !== m && t[i - 1] !== m && !(m === "_" && /\w/.test(t[i - 1] ?? ""));
      const fin = t.indexOf(m, i + m.length);
      if ((m.length > 1 || suelto) && fin > i + m.length && t[i + m.length] !== " ") {
        if (!mejor || i < mejor.i || (i === mejor.i && m.length > mejor.m.length)) mejor = { i, fin, m, tag };
        break;
      }
      i = t.indexOf(m, i + 1);
    }
  }
  if (!mejor) return t ? [t] : [];
  const { i, fin, m, tag: Tag } = mejor;
  return [
    ...(i > 0 ? [t.slice(0, i)] : []),
    <Tag key={`${k}-${i}`}>{trozos(t.slice(i + m.length, fin), `${k}-${i}`)}</Tag>,
    ...trozos(t.slice(fin + m.length), `${k}-${fin}`),
  ];
}

function Lineas({ lineas }: { lineas: string[] }) {
  return (
    <>
      {lineas.map((l, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          <EnLinea texto={l} />
        </Fragment>
      ))}
    </>
  );
}

/** Párrafos con formato. Las líneas seguidas que empiezan por "> " forman una cita. */
export function TextoConFormato({ texto }: { texto: string }) {
  return (
    <>
      {texto.split(/\n\s*\n/).map((p, i) => {
        const grupos: { cita: boolean; lineas: string[] }[] = [];
        for (const linea of p.split("\n")) {
          const cita = /^\s*>/.test(linea);
          const limpia = cita ? linea.replace(/^\s*>\s?/, "") : linea;
          const ultimo = grupos.at(-1);
          if (ultimo && ultimo.cita === cita) ultimo.lineas.push(limpia);
          else grupos.push({ cita, lineas: [limpia] });
        }
        return grupos.map((g, j) =>
          g.cita ? (
            <blockquote key={`${i}-${j}`} className="texto-cita">
              <Lineas lineas={g.lineas} />
            </blockquote>
          ) : (
            <p key={`${i}-${j}`}>
              <Lineas lineas={g.lineas} />
            </p>
          ),
        );
      })}
    </>
  );
}
