// Copia todo el almacén de Vercel Blob al repo, para que la web funcione sin almacén (solo lectura).
//
//   node --env-file=.env.local scripts/copiar-almacen.mjs [--sin-registro]
//
// Necesita BLOB_READ_WRITE_TOKEN (Vercel › Storage › el almacén › .env.local).
// Deja:
//   puertas/NN/puerta.json  → content/NN/puerta.json
//   puertas/NN/<medio>      → public/medios/NN/<medio>   (se sirven como archivos estáticos)
//   ajustes.json            → ajustes.json
//   secreta.json            → content/secreta.json
//   respuestas/, contestaciones/, aperturas/, visitas/, canjes/ → content/_registro/…
// No copia intentos/ ni avisos/ (solo servían para el panel y los avisos).
// Solo lee del almacén: no borra ni cambia nada allí.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { list, get } from "@vercel/blob";

const RAIZ = process.cwd();
const REGISTRO = ["respuestas", "contestaciones", "aperturas", "visitas", "canjes"];
const conRegistro = !process.argv.includes("--sin-registro");

if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
  console.error("Falta BLOB_READ_WRITE_TOKEN. Pásalo con --env-file=.env.local");
  process.exit(1);
}

/** A dónde va cada cosa del almacén, o null si no se copia. */
function destino(p) {
  let m = p.match(/^puertas\/(\d{2})\/([^/]+)$/);
  if (m) return m[2] === "puerta.json" ? path.join("content", m[1], "puerta.json") : path.join("public", "medios", m[1], m[2]);
  if (p === "ajustes.json") return "ajustes.json";
  if (p === "secreta.json") return path.join("content", "secreta.json");
  m = p.match(/^([a-z]+)\/([^/]+)$/);
  if (m && conRegistro && REGISTRO.includes(m[1])) return path.join("content", "_registro", m[1], m[2]);
  return null;
}

const todos = [];
let cursor;
do {
  const r = await list({ cursor, limit: 1000 });
  todos.push(...r.blobs);
  cursor = r.hasMore ? r.cursor : undefined;
} while (cursor);

const MB = (b) => (b / 1024 / 1024).toFixed(1) + " MB";
let copiados = 0, bytes = 0;
const saltados = new Map();
const grandes = [];
for (const b of todos) {
  const d = destino(b.pathname);
  if (!d) {
    const k = b.pathname.split("/")[0];
    saltados.set(k, (saltados.get(k) ?? 0) + 1);
    continue;
  }
  const res = await get(b.pathname, { access: "private" });
  if (!res || res.statusCode !== 200) throw new Error(`No se pudo bajar ${b.pathname}`);
  const ruta = path.join(RAIZ, d);
  await mkdir(path.dirname(ruta), { recursive: true });
  await writeFile(ruta, Readable.fromWeb(res.stream));
  copiados++;
  bytes += b.size;
  if (b.size > 50 * 1024 * 1024) grandes.push(`${d} (${MB(b.size)})`);
  process.stdout.write(`\r${copiados} archivos, ${MB(bytes)}   `);
}

console.log(`\n\nCopiados ${copiados} archivos (${MB(bytes)}) de ${todos.length} en el almacén.`);
if (saltados.size) console.log("Sin copiar:", [...saltados].map(([k, n]) => `${k} (${n})`).join(", "));
if (grandes.length) console.log("⚠️  Archivos de más de 50 MB (GitHub no admite más de 100 MB por archivo):\n  " + grandes.join("\n  "));
console.log("\nSiguiente paso: comprobar con SOLO_LECTURA=1 npm run dev y hacer commit.");
