// Convierte las fotos .jpg/.jpeg/.png de content/ a .webp (máx. 1600 px) y actualiza puerta.json.
// Uso: npm run optimizar            (todas las puertas)
//      npm run optimizar -- 05      (solo la puerta 05)
import { readdirSync, readFileSync, writeFileSync, unlinkSync, statSync, renameSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const RAIZ = path.join(process.cwd(), "content");
const solo = process.argv[2];
const carpetas = readdirSync(RAIZ).filter((d) => /^\d{2}$/.test(d) && (!solo || d === solo.padStart(2, "0")));

for (const d of carpetas) {
  const dir = path.join(RAIZ, d);
  const jsonRuta = path.join(dir, "puerta.json");
  let json = readFileSync(jsonRuta, "utf8");
  for (const f of readdirSync(dir)) {
    const ruta = path.join(dir, f);
    const ext = path.extname(f).toLowerCase();
    const esConvertible = [".jpg", ".jpeg", ".png", ".heic"].includes(ext);
    const esWebpGrande = ext === ".webp" && statSync(ruta).size > 1.5 * 1024 * 1024;
    if (!esConvertible && !esWebpGrande) continue;
    const salida = f.replace(/\.[^.]+$/, ".webp");
    const tmp = path.join(dir, `.tmp-${salida}`);
    await sharp(ruta).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(tmp);
    if (esConvertible) unlinkSync(ruta);
    renameSync(tmp, path.join(dir, salida));
    json = json.split(`"${f}"`).join(`"${salida}"`);
    console.log(`${d}/${f} → ${salida} (${(statSync(path.join(dir, salida)).size / 1024).toFixed(0)} KB)`);
  }
  writeFileSync(jsonRuta, json);
}
console.log("Listo.");
