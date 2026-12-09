# Calendario de adviento

24 puertas, una por día del 1 al 24 de diciembre. Next.js (App Router) + TypeScript, desplegado en Vercel, sin base de datos.

- Cada puerta se desbloquea a las 00:00 de su día (hora del servidor, en la zona que elijas) y se puede volver a abrir hasta el 6 de enero.
- Nada de una puerta llega al navegador antes de su día: ni el texto, ni las fotos, ni los enlaces.
- El contenido se edita desde el móvil en `/config` y se guarda en un almacén privado de Vercel Blob.
- Hay una versión de prueba en `/demo` para enseñarla sin destripar nada.

**Índice:** [Desplegar en Vercel](#desplegar-en-vercel-paso-a-paso) · [Variables](#variables-de-entorno) · [Panel /config](#panel-de-configuración) · [Aperturas](#aperturas) · [Puertas sorpresa](#puertas-sorpresa) · [Pegatinas, cartera y mapa](#pegatinas-cartera-mapa-y-pista-de-mañana) · [Qué ve ella](#qué-ve-ella) · [Demo](#versión-de-prueba-demo) · [Bloqueo](#cómo-funciona-el-bloqueo) · [Contenido](#añadir-o-cambiar-una-puerta) · [Límites](#límites-de-tamaño) · [Copia para otra persona](#hacer-una-copia-para-otra-persona) · [Local](#arrancar-en-local)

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

- Eliges el diseño (Clásico, Noche de regalos o Bosque nevado), si hay que abrir las puertas en orden y qué efectos se ven (nieve, guirnalda de luces, lluvia de estrellas).
- Entras en cada puerta, subes fotos/audios/vídeos (las fotos se pasan solas a .webp), escribes la carta, el vale, la canción… y eliges cómo se abre.
- "Guardar y ver cómo queda" te enseña la puerta tal cual la verá ella, aunque todavía no toque.

**Ojo:** quien tenga `ADMIN_CLAVE` puede ver todas las puertas antes de tiempo. Para ella el bloqueo sigue igual: sin esa contraseña, nada se puede ver antes de su día.

El diseño que elijas aquí es el de partida; ella puede cambiarlo en su móvil con el selector del final del calendario (ver [Qué ve ella](#qué-ve-ella)). Para comparar diseños mientras pruebas, usa ese mismo selector.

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

## Puertas sorpresa

En cualquier puerta puedes poner un reto en lugar de la animación. Se configura en `/config` → la puerta → **🎁 Puerta sorpresa**:

| tipo | cómo es |
|------|---------|
| ❓ Pregunta | escribe la respuesta. Pones una o varias que valgan (una por línea); da igual mayúsculas, tildes y signos (`¡París!` = `paris`) |
| 🔘 Opciones | elige entre 2 y 6 opciones; marcas cuál es la buena |
| 🃏 Parejas | minijuego de memoria con 6 parejas de cartas navideñas |
| 🧩 Puzle | una foto de la puerta troceada en 9 o 16 piezas; toca dos para cambiarlas. Puede mantener pulsado para ver la foto entera |
| 🔠 Sopa de letras | hasta 10 palabras vuestras escondidas en horizontal, vertical o diagonal. Se marcan deslizando el dedo o tocando la primera y la última letra |

- **Pista:** opcional, sale después del primer fallo.
- **Me rindo:** aparece tras los fallos que digas (3 por defecto). Le enseña la respuesta y abre la puerta. En el puzle y la sopa sale pasados unos 2 minutos.
- **Seguridad:**
  - La respuesta se comprueba en el servidor y nunca llega al navegador.
  - Mientras no lo supere, de esa puerta solo viaja la pregunta. No viaja ni el contenido, ni las fotos (tampoco se precargan), ni la respuesta.
  - El reto no se salta el bloqueo por fecha: antes de su día ni siquiera se puede responder.
- Al superarlo se guarda en su navegador (una cookie por puerta), así que si vuelve a entrar ya la ve abierta.
- La vista previa del panel ("Guardar y ver cómo queda") también enseña el reto, para que lo pruebes. Ahí no se guarda nada: cada vez que entras sale otra vez, y a ella no se le marca como superado.

En `puerta.json` se escribe así:

```json
"reto": { "tipo": "pregunta", "pregunta": "¿Dónde nos conocimos?", "respuestas": ["retiro", "el retiro"], "pista": "Hay un lago", "intentos": 3 }
"reto": { "tipo": "opciones", "pregunta": "¿Cuál fue nuestra primera peli?", "opciones": ["Up", "Coco", "Frozen"], "correcta": 1 }
"reto": { "tipo": "memoria" }
"reto": { "tipo": "puzle", "foto": "foto.webp", "piezas": 4 }
"reto": { "tipo": "sopa", "palabras": ["retiro", "churros", "luna"] }
```

Todos los minijuegos funcionan sin sonido.

## Pegatinas, cartera, mapa y pista de mañana

En `/config` → la puerta → **⭐ Pegatina, mapa y pista**. Debajo del calendario tiene tres botones: ⭐ Pegatinas, 👛 Cartera y 🗺️ Mapa. Solo ve lo de las puertas que ya ha abierto (y, si son sorpresa, que ha superado).

- **Pegatinas:** cada puerta le da una pegatina para un álbum de 24 huecos. Si no eliges ninguna, cada día trae una distinta. Puedes elegir otra o escribir cualquier emoji.
- **Cartera:** los bloques 🎟️ Vale se le guardan solos en la cartera. Cuando quiera usar uno, toca «Canjear» y se queda sellado con la fecha. Te llega por Telegram y lo ves en `/config` → 👛 Vales canjeados, donde puedes devolvérselo si se equivocó.
- **Mapa de recuerdos:** pon el nombre de un sitio vuestro y sus coordenadas (en Google Maps, mantén pulsado el sitio y copia los números, tipo `40.4153, -3.6845`) y una nota si quieres. Cada puerta con sitio pone una chincheta. Los sitios se unen por orden de puerta con una línea discontinua y, cuando abre la 24, el camino entero se dibuja en dorado. El mapa es de OpenStreetMap/CARTO.
- **Pista de mañana:** un texto que sale al final de la puerta, con lo que trae la siguiente. No hay en la 24.

En `puerta.json`:

```json
"pegatina": "🐧",
"lugar": { "nombre": "Parque del Retiro", "lat": 40.41526, "lon": -3.684416, "nota": "La barca" },
"pistaManana": "Mañana toca algo que suena…"
```

## Formato de los textos

En las cartas, los textos y el texto de las canciones hay botones para dar formato: selecciona un trozo y toca uno. También se puede escribir a mano:

| escribes | sale |
|---|---|
| `**negrita**` | **negrita** |
| `*cursiva*` | *cursiva* |
| `~~tachado~~` | ~~tachado~~ |
| `==resaltado==` | subrayado con rotulador dorado |
| `> una línea` | cita en cursiva con una raya dorada (ideal para trozos de canciones) |

Un salto de línea se respeta tal cual y una línea en blanco separa párrafos. Los pies de foto, el detalle de los vales, la pista de mañana y la nota del mapa también admiten negrita, cursiva, tachado y resaltado.

## Qué ve ella

1. **PIN** (si has puesto `PIN`): una pantalla con lazo pide el código. Se recuerda 90 días en ese navegador.
2. **Sobre de portada:** un sobre "Para `NOMBRE`" que se abre al tocarlo (una vez por sesión).
3. **Calendario:** las 24 puertas desordenadas, con la guirnalda de luces y la nieve si están activadas.
   - Las cerradas llevan candado y, al tocarlas, dicen cuánto falta.
   - La de hoy lleva la etiqueta "hoy".
   - **La que toca abrir** (la primera disponible que aún no ha abierto) brilla con un halo que late y un reflejo, y lleva "ábreme". Si se salta un día, brilla la que se dejó.
   - Las que ya abrió se quedan entornadas.
4. **Puerta:** la animación de apertura que toque, luego el contenido con lluvia de estrellas (y confeti el 24).
5. **Nieve viva:** si la nieve está activada, cae en un canvas ligero. Al inclinar el móvil, el viento la lleva hacia ese lado, y también se puede empujar arrastrando el dedo. Al final del calendario hay dos botones discretos: "❄ Nieve: sí/no", para apagarla en ese móvil, y en iPhone "📱 Moverla inclinando el móvil", porque iOS pide permiso para usar el sensor. Si no da permiso, se sigue moviendo con el dedo. Con "reducir movimiento" activado en el móvil, la nieve se queda quieta. Se para sola cuando la pestaña no se ve.
6. **Nieve al tocar:** donde toque la pantalla salen unos copitos que caen despacio y se desvanecen (en todas las páginas menos `/config`; con "reducir movimiento" no salen).
7. **Racha:** bajo la cabecera pone "Llevas N días seguidos abriendo puertas 🔥". Cuenta los días (hora de España) en los que ha abierto alguna puerta en ese móvil. Si se salta un día, sale una bronca graciosa hasta que abra la de hoy, y la racha vuelve a empezar.
8. **Selector de diseño:** al final del calendario hay una fila discreta con 3 circulitos (Clásico, Noche de regalos, Bosque nevado). El que elija se guarda en su móvil y manda sobre el diseño del panel. El panel `/config` se pinta con el diseño guardado en los ajustes, y cambia al momento al elegir otro.

### Puerta secreta

Una estrellita ✦ casi invisible en la esquina de la cabecera, que brilla de vez en cuando y lleva a `/secreta`, una puerta extra con su propio contenido (mismos bloques, apertura y reto que cualquier puerta).

- Se edita en `/config` → **Puerta secreta** → "Editar contenido" (por dentro es el hueco 25: `content/25/` o `puertas/25/` en la nube).
- **Bloqueada** (lo normal hasta que la tengas lista) no existe para ella: ni la estrella ni sus estilos llegan al móvil, y `/secreta` y sus fotos dan el mismo 404 que una dirección inventada.
- Con el botón **Desbloquearla** aparece la estrella al momento. Se puede volver a bloquear cuando quieras. El estado se guarda en `secreta.json` (en la nube, o en `content/` en local).

### Aviso de cada mañana y globito del icono

- Al final del calendario hay un botón "🔔 Avisarme cada mañana de la puerta nueva". Al aceptarlo, cada día sobre las 9:00 (hora de España) le llega "Tienes una puerta nueva 🎁". El 24 el mensaje es de Nochebuena.
- **iPhone:** solo funciona con iOS 16.4 o más y abriendo el calendario desde la pantalla de inicio (Safari → Compartir → "Añadir a pantalla de inicio"). En Safari normal, el botón se cambia por esa explicación.
- **Globito del icono:** iOS no deja cambiar el dibujo del icono de una web instalada, así que se usa el número rojo del icono: cuántas puertas disponibles le quedan por abrir. Se pone al llegar el aviso y se actualiza cada vez que abre la web (en iPhone, solo si ha aceptado los avisos).
- **Configurarlo (una vez):** ejecuta `npx web-push generate-vapid-keys` y pon en Vercel → Settings → Environment Variables `VAPID_PUBLICA` (Public Key), `VAPID_PRIVADA` (Private Key) y `CRON_SECRET` (una cadena aleatoria de 16 caracteres o más). Luego **Redeploy**. El envío lo hace un cron de Vercel (`vercel.json`) a las 08:00 UTC, que en diciembre son las 9:00 en España; en el plan gratuito Vercel puede lanzarlo en cualquier momento de esa hora.
- En `/config` → **Aviso de cada mañana** se ve cuántos móviles están apuntados y hay un botón para mandar un aviso de prueba.

### Intentos de abrir antes de tiempo (solo para ti)

Cada vez que toca una puerta que aún no toca, o entra a mano en `/puerta/N` antes de tiempo, se apunta en el almacén privado (`intentos/`). Ella no ve nada distinto. En `/config` → **Intentos de abrir antes de tiempo** está la lista con fecha, hora y puerta, el total por puerta y un botón para borrar el registro. Junto a cada intento sale desde qué aparato fue (iPhone, Android, PC…).

**Los tuyos no cuentan:** si el móvil u ordenador tiene abierta la sesión del panel `/config` (la cookie dura 30 días), sus intentos se marcan como tuyos, se apartan de la lista y no mandan Telegram. Entra una vez en `/config` desde cada aparato con el que vayas a trastear el calendario.

**Aviso por Telegram (opcional):** pon en Vercel `TELEGRAM_TOKEN` (el token que te dio @BotFather) y `TELEGRAM_CHAT_ID` (tu id de chat) y haz Redeploy. Para saber tu id: escríbele cualquier cosa a tu bot y abre `https://api.telegram.org/bot<TOKEN>/getUpdates`; es el número de `"chat":{"id": ...}`. Te llega un mensaje por cada intento ("🔒 Ha intentado abrir la puerta 7 desde un iPhone. Faltan 4 días."), sin límite.

### Lo que ves tú en /config (y por Telegram)

- **🎁 Cuándo abre cada puerta:** la primera vez que abre cada una, con la hora, y a qué hora suele abrirlas. Telegram: "🎁 Ha abierto la puerta 5 (3 dic, 08:42, desde un iPhone)".
- **👋 Cuándo entra:** cada vez que entra al calendario y cada vez que vuelve a mirar una puerta que ya había abierto. Sin límite: cada vez, un Telegram.
- **💌 Lo que te responde:** al final de cada puerta (y de la secreta) puede dejarte una reacción (❤️ 😂 🥹 😍 😭 🔥) y una notita. Te llega por Telegram al momento. Desde el panel puedes **contestar** a cada notita (y cambiar o quitar la contestación): ella la ve al final de esa puerta, y mientras no la haya leído le sale un 💌 en la puerta y un aviso arriba del calendario.

Como con los intentos, lo que haga un aparato con tu sesión de `/config` abierta se marca como tuyo y no cuenta ni manda Telegram. Todo se guarda en el almacén privado (`aperturas/`, `visitas/`, `respuestas/`, `contestaciones/`).

### Pista de la puerta secreta

En `/config` → **Puerta secreta** puedes escribir una pista y elegir en qué puerta sale. Aparece al final de esa puerta solo mientras la secreta esté desbloqueada.

### Álbum final

Desde el 25 de diciembre sale un botón "📸 Ver nuestro álbum" en el calendario. Lleva a `/album`: todas las fotos de las 24 puertas en polaroids, y al tocar una se ve en grande y se puede pasar a la siguiente. Se queda para siempre, también después del 7 de enero.

### Precarga (sin tirones)

- En cuanto el calendario sabe qué puerta toca, descarga por adelantado su página y sus fotos. El servidor solo da esa lista si la puerta ya se puede abrir (`/api/precarga/N`, con PIN); para las futuras responde 404.
- Al abrir una puerta, las fotos se descargan mientras dura la animación y el contenido no aparece hasta que están listas. Si la red va muy lenta, sale "Un momento…" (como mucho 4 segundos).

### Volver a ver las puertas cerradas

Las puertas abiertas se recuerdan en el `localStorage` del navegador (`puertas-vistas`, y `puertas-vistas-demo` en la demo), y los días de la racha en `racha-dias`. El diseño elegido está en `tema` / `tema-demo`. Borrando los datos del sitio en el navegador se vuelve a empezar; el bloqueo por fecha no cambia.

## Versión de prueba (/demo)

En `/demo` hay una copia para enseñar a quien quieras, por ejemplo `https://tu-web.vercel.app/demo`:

- Pide PIN igual que la de verdad, pero vale cualquier número. Ese PIN no da acceso a la web real.
- Todas las puertas están abiertas y se hace como si fuera Nochebuena.
- Usa solo el contenido de ejemplo de `content-demo/`. Nunca lee la nube ni el contenido real.
- Cuando se han abierto las 24, aparece un botón para cerrarlas todas y empezar de nuevo.
- Tiene su propio selector de diseño y su propia lista de puertas vistas, separados de la web real.
- Las puertas 16 (pregunta), 18 (opciones) y 20 (parejas) son puertas sorpresa de ejemplo. Al reiniciar, también se vuelven a cerrar.

Para cambiar lo que se ve en la demo, edita `content-demo/` igual que `content/`.

## Cómo funciona el bloqueo

- La puerta N se abre el N de diciembre a las 00:00 en `ZONA_HORARIA` (por defecto `Europe/Madrid`) y se puede volver a abrir hasta el 6 de enero.
- La fecha se comprueba siempre en el servidor. La página de una puerta futura no lee su `puerta.json`, así que su contenido no llega nunca al navegador.
- El contenido está en `content/`, que **no** es pública. Los medios se sirven por `/api/media/NN/archivo`, que devuelve 404 si la puerta aún no toca (o si falta el PIN).
- Cambiar la hora del móvil no sirve de nada: las cuentas atrás usan la hora del servidor.
- Si ella vive en otra zona, cámbiala con `ZONA_HORARIA`. Por ejemplo, con `Atlantic/Canary` cada puerta se abre a las 00:00 de Canarias (la 01:00 en la península). La cuenta atrás se ve bien esté donde esté el móvil.
- `/config` solo existe con `ADMIN_CLAVE` y almacén Blob; sin la contraseña da 404 igual que una página que no existe.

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

## Límites de tamaño

### Subiendo desde /config (lo normal)

- Cada archivo puede pesar hasta **500 MB**. Los de más de 20 MB se suben por partes, directos del navegador al almacén, sin pasar por el servidor.
- Las fotos se reducen solas en el navegador antes de subirlas (a .webp, o .jpg si el navegador no sabe hacer .webp).
- Formatos: fotos (jpg, png, webp, gif, avif; las HEIC del iPhone se convierten solas al subirlas desde Safari), audio (mp3, m4a, aac, ogg) y vídeo (mp4, mov, webm). Para vídeo, mejor **mp4**: los .mov del iPhone a veces no se ven en Android.
- El almacén Blob tiene un límite de espacio y de transferencia según tu plan de Vercel (míralo en Storage → tu almacén). Para 24 puertas con fotos y algún vídeo de 720p sobra con el plan gratuito, pero si subes vídeos de varios cientos de MB, mira el consumo.
- Audio y vídeo se sirven por trozos de 4 MB como mucho (Vercel no deja respuestas de más de ~4,5 MB), así que se pueden adelantar y no se cortan.

### Metiéndolos en el repo (`content/`)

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
| `ZONA_HORARIA`    | Zona en la que se abren las puertas, en formato IANA. Por defecto `Europe/Madrid`; para Canarias, `Atlantic/Canary` |
| `PIN`             | Código para entrar (opcional) |
| `SECRETO_SESION`  | Cadena aleatoria larga para firmar las sesiones (PIN y admin) |
| `ADMIN_CLAVE`     | Contraseña del panel online (mínimo 8 caracteres) |
| `BLOB_STORE_ID` / `BLOB_READ_WRITE_TOKEN` | Las pone Vercel al conectar el almacén Blob privado |
| `VAPID_PUBLICA` / `VAPID_PRIVADA` | Claves de los avisos al móvil (`npx web-push generate-vapid-keys`) |
| `CRON_SECRET`     | Cadena aleatoria (16+ caracteres) con la que Vercel llama cada mañana a `/api/avisos` |
| `TELEGRAM_TOKEN` / `TELEGRAM_CHAT_ID` | Aviso por Telegram de los intentos de abrir antes de tiempo (opcional) |
| `FECHA_SIMULADA`  | Solo desarrollo, ver [Arrancar en local](#arrancar-en-local). En producción se ignora |

Todas son opcionales salvo `SECRETO_SESION` si usas `PIN` o `ADMIN_CLAVE`. Al cambiar cualquier variable en Vercel hay que hacer **Redeploy** para que se aplique.

## Desplegar en Vercel (paso a paso)

1. Sube el repo a GitHub (privado).
2. En Vercel: Add New → Project → importa el repo. Framework: Next.js (lo detecta solo). Deploy.
3. **Almacén:** en el proyecto, Storage → Create → **Blob** → acceso **Private** → conéctalo al proyecto (Production, y Preview/Development si quieres). Vercel añade sola `BLOB_STORE_ID`, que funciona por OIDC sin token. Si tu almacén es antiguo y te da `BLOB_READ_WRITE_TOKEN`, también vale.
4. **Variables:** en Settings → Environment Variables añade:
   - `NOMBRE`: el nombre de la portada.
   - `PIN`: el código que le darás a ella.
   - `SECRETO_SESION`: una cadena aleatoria larga (por ejemplo, el resultado de `openssl rand -hex 32`).
   - `ADMIN_CLAVE`: tu contraseña del panel, de 8 caracteres o más, que ella no sepa.
   - `ZONA_HORARIA` si ella no está en la península (por ejemplo `Atlantic/Canary`).
   - **No** pongas `FECHA_SIMULADA`.
5. Deployments → los tres puntos del último → **Redeploy**.
6. Comprueba:
   - `https://tu-web/` pide el PIN.
   - `https://tu-web/config` pide tu contraseña; entra y rellena las puertas.
   - `https://tu-web/demo` funciona con cualquier PIN.

Cada push a `main` vuelve a desplegar solo. Lo que subes desde `/config` no necesita push.

## Hacer una copia para otra persona

Por ejemplo, para que otra pareja tenga su propio calendario. Cada proyecto de Vercel tiene su propio almacén y sus propias variables, así que la otra persona **no ve nunca tu contenido real**: lo tuyo vive en tu almacén Blob, no en el repo. En el repo no hay contenido (el de ejemplo está solo en `content-demo/`, para `/demo`).

- **Si la gestionas tú:** en Vercel, Add New → Project → importa **este mismo repo** otra vez con otro nombre de proyecto. Luego sigue los pasos 3 a 6 de [Desplegar](#desplegar-en-vercel-paso-a-paso) con un almacén Blob **nuevo** (no conectes el tuyo) y sus propias `NOMBRE`, `PIN`, `SECRETO_SESION` y `ADMIN_CLAVE`. Sin `ZONA_HORARIA`, se abre a las 00:00 peninsulares. Cada mejora que subas a `main` les llega también a ellos.
- **Si la quiere gestionar esa persona:** que haga un fork o una copia del repo en su GitHub (o invítala al repo privado) y que lo despliegue en su propia cuenta de Vercel con los mismos pasos.

Ella entra en su `/config` con su `ADMIN_CLAVE` y rellena sus puertas. Mientras no suba nada, las puertas salen vacías.

## PWA

Tiene manifest e iconos: en Android, Chrome ofrece "Instalar aplicación"; en iPhone, Safari → Compartir → "Añadir a pantalla de inicio".

## Estructura

| Carpeta / archivo | Qué es |
|-------------------|--------|
| `app/` | Páginas: portada, `puerta/[dia]`, `config/`, `demo/` y las rutas `api/media` y `api/precarga` |
| `components/` | Calendario, aperturas (`Revelado.tsx` y `AperturasNuevas.tsx`), puertas sorpresa (`RetoPuerta.tsx`), nieve (`Nieve.tsx`), vista de puerta, panel |
| `lib/` | Fechas y bloqueo (`fechas.ts`), sesión y PIN, retos (`reto.ts`), panel, almacén (repo + nube), demo |
| `content/` | Contenido real de cada puerta, vacío de serie (lo de la nube manda sobre esto) |
| `content-demo/` | Contenido de la versión de prueba |
| `ajustes.json` | Diseño, orden obligatorio y efectos por defecto |
| `scripts/` | `npm run optimizar` y `npm run comprobar` |
