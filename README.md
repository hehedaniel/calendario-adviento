# Calendario de adviento

24 puertas, una por día del 1 al 24 de diciembre. Next.js (App Router) + TypeScript, desplegado en Vercel, sin base de datos.

## Arrancar en local

```bash
npm install
cp .env.example .env.local   # y rellena lo que quieras
npm run dev
```

Abre http://localhost:3000.

### Probar puertas antes de tiempo (solo en desarrollo)

En `.env.local` pon, por ejemplo:

```
FECHA_SIMULADA=2026-12-24T09:00
```

Solo funciona con `npm run dev`. En producción (`npm run build && npm start`, o en Vercel) se ignora siempre: allí manda la hora real del servidor.

Las puertas que ya has abierto se recuerdan en el navegador; para verlas cerradas otra vez, borra el `localStorage` del sitio.

## Panel de configuración

Está en `/config`. Funciona de dos formas:

- **En local** (`npm run dev`, sin almacén en la nube): entra sin contraseña y lo que cambies se guarda en `content/` y `ajustes.json`. Luego commit y push.
- **Online** (en la web publicada): entras con `ADMIN_CLAVE` desde el móvil o el ordenador y lo que cambies se guarda en un almacén **privado** de Vercel Blob. Se ve al momento, sin push. Los vídeos van directos del navegador al almacén, así que pueden ser grandes.

Si en producción falta `ADMIN_CLAVE` (o tiene menos de 8 caracteres) o no hay almacén Blob conectado, `/config` da 404.

Lo que se sube online manda sobre lo del repo: si una puerta tiene `puerta.json` en la nube, se usa ese; los archivos del repo siguen disponibles para usarlos en los bloques (salen marcados como "repo", y en la nube como "nube").

### Activar el panel online (una vez)

1. En Vercel, en tu proyecto: Storage → Create → **Blob**, elige acceso **Private** y conéctalo al proyecto. Vercel añade solo `BLOB_STORE_ID` (o `BLOB_READ_WRITE_TOKEN` en almacenes antiguos); vale cualquiera de los dos.
2. En Settings → Environment Variables añade `ADMIN_CLAVE` (una contraseña larga que ella no sepa) y `SECRETO_SESION` si no lo tenías.
3. Redeploy. Entra en `https://tu-web/config`.

Para trabajar en local contra el mismo almacén: `npx vercel env pull .env.local` y `npm run dev`.

Desde el panel:

- Eliges el diseño (Clásico, Nórdico, Noche de regalos o Papel kraft), si hay que abrir las puertas en orden y qué efectos se ven (nieve, guirnalda de luces, lluvia de estrellas).
- Entras en cada puerta, subes fotos/audios/vídeos (las fotos se pasan solas a .webp), escribes la carta, el vale, la canción… y eliges cómo se abre.
- "Guardar y ver cómo queda" te enseña la puerta tal cual la verá ella, aunque todavía no toque.

**Ojo:** quien tenga `ADMIN_CLAVE` puede ver todas las puertas antes de tiempo. Para ella el bloqueo sigue igual: sin esa contraseña, nada se puede ver antes de su día.

Mientras pruebas en local, el botón 🎨 de arriba a la derecha cambia de diseño al vuelo (solo en desarrollo).

## Aperturas

La primera vez que abre cada puerta tiene que "destaparla". Hay catorce formas y, si no eliges ninguna, van rotando día a día sin repetirse hasta el día 15. La 24 siempre es el regalo:

| apertura | cómo es |
|----------|---------|
| `regalo` | una caja con lazo; al tocar, la tapa sale volando |
| `rasca`  | tarjeta dorada de rasca y gana |
| `sobre`  | sobre con sello de lacre |
| `hielo`  | bloque de hielo que se agrieta a golpes |
| `telon`  | telón de teatro que se abre |
| `bola`   | bola de nieve que se agita; cuando se posa la nieve, se abre |
| `vaho`   | ventana empañada que se limpia con el dedo |
| `calcetin` | calcetín de chimenea del que se tira y cae un regalo |
| `galleta` | galleta de jengibre que se come a mordiscos |
| `pergamino` | pergamino al que se le quita el lazo y se desenrolla |
| `puzle`  | puzle de 4 piezas que se encajan tocándolas |
| `copo`   | copo de nieve que se derrite dejando el dedo encima |
| `llave`  | llave dorada que se arrastra hasta la cerradura (o se toca) |
| `cascanueces` | cascanueces que parte la nuez en dos toques |
| `nada`   | sin animación |

Después sale una lluvia de estrellas (y confeti el día 24). Si se ha saltado alguna puerta anterior, se le pide que la abra primero.

## Versión de prueba (/demo)

En `/demo` hay una copia para enseñar a quien quieras, por ejemplo `https://tu-web.vercel.app/demo`:

- Pide PIN igual que la de verdad, pero vale cualquier número. Ese PIN no da acceso a la web real.
- Todas las puertas están abiertas y se hace como si fuera Nochebuena.
- Usa solo el contenido de ejemplo de `content-demo/`. Nunca lee la nube ni el contenido real.
- Cuando se han abierto las 24, aparece un botón para cerrarlas todas y empezar de nuevo.

Para cambiar lo que se ve en la demo, edita `content-demo/` igual que `content/`.

## Cómo funciona el bloqueo

- La puerta N se abre el N de diciembre a las 00:00 en `ZONA_HORARIA` (por defecto `Europe/Madrid`) y se puede volver a abrir hasta el 6 de enero.
- La fecha se comprueba siempre en el servidor. La página de una puerta futura no lee su `puerta.json`, así que su contenido no llega nunca al navegador.
- El contenido está en `content/`, que **no** es pública. Los medios se sirven por `/api/media/NN/archivo`, que devuelve 404 si la puerta aún no toca (o si falta el PIN).
- Cambiar la hora del móvil no sirve de nada: las cuentas atrás usan la hora del servidor.

## Añadir o cambiar una puerta

Cada puerta es una carpeta `content/01` … `content/24` con un `puerta.json` y sus archivos:

```json
{
  "titulo": "Aquel viaje",
  "subtitulo": "Opcional",
  "apertura": "rasca",
  "bloques": [
    { "tipo": "foto", "archivo": "foto.webp", "pie": "Lisboa, 2024" },
    { "tipo": "carta", "texto": "Párrafo uno.\n\nPárrafo dos.", "firma": "D." }
  ]
}
```

Tipos de bloque (puedes mezclar varios en la misma puerta):

| tipo      | campos |
|-----------|--------|
| `foto`    | `archivo`, `pie?` |
| `fotos`   | `archivos` (lista), `pie?` — se ven en carrusel |
| `carta`   | `texto` (párrafos separados por línea en blanco), `firma?` |
| `audio`   | `archivo` (.mp3 / .m4a), `titulo?` |
| `video`   | `archivo` (.mp4) **o** `youtube` (enlace), `poster?`, `titulo?` |
| `vale`    | `texto` ("vale por…"), `detalle?` |
| `cancion` | `url` (Spotify o YouTube), `texto?` |
| `texto`   | `texto` |

La puerta 24 sale con diseño especial y confeti automáticamente.

Después de tocar el contenido:

```bash
npm run optimizar   # pasa .jpg/.png a .webp de 1600 px y actualiza puerta.json
npm run comprobar   # revisa que todo esté bien y avisa si algo pesa demasiado
```

y haz push: Vercel lo despliega solo.

## Medios pesados (vídeos)

Los medios van dentro del despliegue y se sirven por trozos, así que funcionan con los límites de Vercel siempre que:

- Fotos: `.webp`, menos de 1,5 MB cada una (`npm run optimizar` lo hace).
- Audios: `.m4a` o `.mp3` a 96–128 kbps.
- Vídeos: `.mp4` (H.264 + AAC), 720p, idealmente menos de 25 MB. Para comprimir uno con ffmpeg:
  ```bash
  ffmpeg -i original.mov -vf "scale=-2:720" -c:v libx264 -crf 26 -preset slow -c:a aac -b:a 128k -movflags +faststart video.mp4
  ```
- Todo `content/` junto por debajo de ~200 MB (Vercel limita cada función a 250 MB).

Si un vídeo es muy largo, súbelo a YouTube como **oculto** y usa `"youtube": "https://youtu.be/…"` en el bloque `video`: el enlace solo llega al navegador cuando la puerta ya está abierta.

## Variables de entorno

| Variable          | Para qué |
|-------------------|----------|
| `NOMBRE`          | Nombre de la portada |
| `CALENDARIO_ANIO` | Año del calendario (por defecto 2026) |
| `ZONA_HORARIA`    | Zona en la que se abren las puertas (por defecto `Europe/Madrid`; para Canarias, `Atlantic/Canary`) |
| `PIN`             | Código para entrar (opcional) |
| `SECRETO_SESION`  | Cadena aleatoria larga para firmar las sesiones (PIN y admin) |
| `ADMIN_CLAVE`     | Contraseña del panel online (mínimo 8 caracteres) |
| `BLOB_STORE_ID` / `BLOB_READ_WRITE_TOKEN` | Las pone Vercel al conectar el almacén Blob privado |
| `FECHA_SIMULADA`  | Solo desarrollo, ver arriba |

## Desplegar en Vercel

1. Sube el repo a GitHub (privado).
2. En Vercel: Add New → Project → importa el repo. Framework: Next.js (lo detecta solo).
3. En Settings → Environment Variables añade `NOMBRE`, y si quieres `PIN` y `SECRETO_SESION`. **No** pongas `FECHA_SIMULADA`.
4. Deploy. Cada push a `main` vuelve a desplegar.

## PWA

Tiene manifest e iconos: en Android, Chrome ofrece "Instalar aplicación"; en iPhone, Safari → Compartir → "Añadir a pantalla de inicio".
