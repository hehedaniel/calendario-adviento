// Revisa content/01..24: que cada puerta.json sea válido y que sus archivos existan.
// Uso: npm run comprobar
import { existsSync, readFileSync, statSync, readdirSync } from "node:fs";
import path from "node:path";

const RAIZ = path.join(process.cwd(), process.argv[2] || "content");
const TIPOS = ["foto", "fotos", "carta", "audio", "video", "vale", "cancion", "texto"];
const RETOS = ["pregunta", "opciones", "memoria", "puzle", "sopa"];
const MB = 1024 * 1024;
let errores = 0;
let avisos = 0;
let total = 0;

const error = (m) => { errores++; console.log(`  ✗ ${m}`); };
const aviso = (m) => { avisos++; console.log(`  ! ${m}`); };

for (let dia = 1; dia <= 24; dia++) {
  const nn = String(dia).padStart(2, "0");
  const dir = path.join(RAIZ, nn);
  console.log(`Puerta ${nn}`);
  const json = path.join(dir, "puerta.json");
  if (!existsSync(json)) { aviso("vacía (sin puerta.json): saldrá «Esta puerta todavía está vacía» si tampoco hay nada en la nube"); continue; }
  let p;
  try { p = JSON.parse(readFileSync(json, "utf8")); } catch (e) { error(`puerta.json no es JSON válido: ${e.message}`); continue; }
  if (!p.titulo) error("falta el título");
  if (p.apertura && !["auto", "regalo", "rasca", "sobre", "hielo", "telon", "bola", "vaho", "calcetin", "galleta", "pergamino", "puzle", "copo", "llave", "cascanueces", "nada"].includes(p.apertura)) error(`apertura desconocida: ${p.apertura}`);
  if (!Array.isArray(p.bloques) || p.bloques.length === 0) error("no tiene bloques");

  const archivos = [];
  for (const b of p.bloques ?? []) {
    if (!TIPOS.includes(b.tipo)) error(`tipo de bloque desconocido: ${b.tipo}`);
    if (b.archivo) archivos.push(b.archivo);
    if (b.poster) archivos.push(b.poster);
    if (Array.isArray(b.archivos)) archivos.push(...b.archivos);
    if (b.tipo === "video" && !b.archivo && !b.youtube) error("el vídeo necesita archivo o youtube");
    if (b.tipo === "cancion" && !b.url) error("la canción necesita url");
  }
  if (p.reto) {
    if (!RETOS.includes(p.reto.tipo)) error(`tipo de reto desconocido: ${p.reto.tipo}`);
    if (p.reto.tipo === "puzle") { if (p.reto.foto) archivos.push(p.reto.foto); else error("el puzle necesita foto"); }
    if (p.reto.tipo === "sopa" && !(p.reto.palabras ?? []).length) error("la sopa de letras necesita palabras");
  }
  if (p.lugar && (!p.lugar.nombre || !Number.isFinite(p.lugar.lat) || !Number.isFinite(p.lugar.lon))) error("al sitio del mapa le falta nombre, lat o lon");
  for (const a of archivos) {
    const ruta = path.join(dir, a);
    if (!existsSync(ruta)) { error(`no existe el archivo ${a}`); continue; }
    const tam = statSync(ruta).size;
    if (/\.(webp|jpe?g|png|avif|gif)$/i.test(a) && tam > 1.5 * MB) aviso(`${a} pesa ${(tam / MB).toFixed(1)} MB (npm run optimizar)`);
    if (/\.(jpe?g|png)$/i.test(a)) aviso(`${a}: mejor en .webp (npm run optimizar)`);
    if (/\.(mp4|webm|mov)$/i.test(a) && tam > 25 * MB) aviso(`${a} pesa ${(tam / MB).toFixed(1)} MB: comprímelo o súbelo a YouTube como oculto`);
  }
  for (const f of readdirSync(dir)) total += statSync(path.join(dir, f)).size;
}

console.log(`\nContenido total: ${(total / MB).toFixed(1)} MB`);
if (total > 200 * MB) aviso("pasa de 200 MB: Vercel puede rechazar el despliegue (límite de 250 MB por función)");
console.log(errores ? `${errores} error(es), ${avisos} aviso(s)` : `Todo bien${avisos ? ` (${avisos} aviso(s))` : ""} ✓`);
process.exit(errores ? 1 : 0);
