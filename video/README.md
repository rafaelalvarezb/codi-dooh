# Videos explicativos de cobten

Este proyecto genera los tres videos de cobten.com:

| Video | Archivo | Dónde aparece |
|---|---|---|
| Anunciante | `public/landing/experiencia-anunciantes.mp4` | "Ver experiencia para anunciantes" |
| Dueño del estacionamiento | `public/landing/experiencia-estacionamientos.mp4` | "Ver experiencia para estacionamientos" |
| Conductor | `public/landing/experiencia-conductor.mp4` | "Ver video", en Cómo funciona |

Está hecho con [Remotion](https://www.remotion.dev). Es una carpeta aparte con su propio `package.json`, así que la app y Vercel la ignoran.

## Cómo cambiar un video

1. **Texto:** edita `guiones.json`. `voz` es lo que se dice y `texto` lo que se ve en pantalla (cada `\n` es un salto de línea). En `voz`, escribe la marca como **"Cóbten"** (se pronuncia CÓB-ten) y CoDi como **"Codi"**.
2. **Voz:** corre `node voz.mjs`. Usa ElevenLabs con `ELEVENLABS_API_KEY` y `ELEVENLABS_VOICE_ID` de `../.env.local`. Sin la clave, usa la voz de la Mac como borrador. Cada escena dura lo que dura su frase.
3. **Música y efectos:** `node musica.mjs musica <video>` compone la música de un video con ElevenLabs Music (`MUSIC` en el script dice duración y estilo); `node musica.mjs efectos` rehace los efectos de sonido. Las tomas en movimiento de `public/clips/` se hicieron con Higgsfield a partir de las fotos de la landing; si falta una, el video usa la foto.
4. **Revisión:** con `npx remotion studio src/index.ts` ves y ajustas los videos en el navegador.
5. **Render:** `node render.mjs` deja los mp4 y sus portadas en `public/landing/`. Con `BORRADOR=1` saca una versión rápida a media resolución en `out/`.

## Capturas de la plataforma

`node capture/capturar.mjs http://localhost:3000 public/anuncio-cafe.mp4` toma las pantallas reales desde el servidor local (`npm run dev`, con datos demo). Para repetir solo una parte, usa `SOLO=a`, `SOLO=h` o `SOLO=k` (anunciante, host o kiosco).

El anuncio de ejemplo, **"Café Aurora"**, es inventado. Así ninguna marca real aparece como si fuera cliente. Se renderiza con `npx remotion render src/index.ts anuncio-cafe public/anuncio-cafe.mp4`.

`voces.mjs` busca voces mexicanas en ElevenLabs y graba una muestra de cada una para elegir. La voz actual es "Alejandro".
