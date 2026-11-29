/**
 * Music bed and sound effects for the explainer videos (ElevenLabs).
 *
 *   node musica.mjs            → music for every video + all effects
 *   node musica.mjs efectos    → only the effects
 *   node musica.mjs musica     → only the music
 *   node musica.mjs musica conductor → only one video's music
 *
 * Writes public/musica/<video>.mp3 and public/sfx/<name>.mp3.
 * Needs ELEVENLABS_API_KEY in ../.env.local (Eleven Music needs a paid plan).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
for (const line of existsSync(join(HERE, "..", ".env.local")) ? readFileSync(join(HERE, "..", ".env.local"), "utf8").split("\n") : []) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) throw new Error("Falta ELEVENLABS_API_KEY en .env.local");

const MUSIC = {
  anunciante: {
    seconds: 29,
    prompt:
      "High-energy, premium instrumental electronic track for a 28-second tech commercial. 122 BPM. " +
      "Opens with a dark filtered pulse and a rising sweep for 4 seconds, then a confident punchy drop with tight drums, deep sub bass and bright synth stabs. " +
      "Short rhythmic breaks to leave room for a voice-over, a quick build around 20 seconds, and a big satisfying final hit at 26 seconds followed by a short shimmering tail. " +
      "Modern, sleek, cinematic, no vocals.",
  },
  estacionamiento: {
    seconds: 32,
    prompt:
      "Confident, premium instrumental electronic track for a 31-second business tech commercial. 118 BPM. " +
      "Opens with a sparse, tense filtered pulse for 3 seconds, then a sudden bright drop at 3.3 seconds with punchy drums, warm sub bass and uplifting synth chords. " +
      "Steady driving groove with space for a voice-over, a short riser around 23 seconds, and a big satisfying final hit at 25.5 seconds followed by a warm shimmering tail. " +
      "Optimistic, modern, sleek, no vocals.",
  },
  conductor: {
    seconds: 20,
    prompt:
      "Bright, playful, upbeat instrumental electronic pop track for a 19-second mobile payments commercial. 124 BPM. " +
      "Starts light with plucky synths and a soft kick, builds quickly with claps and a bouncy bass, " +
      "a quick riser around 12 seconds and a big happy final hit at 15 seconds followed by a short sparkly tail. " +
      "Fresh, modern, feel-good, no vocals.",
  },
};

const SFX = {
  whoosh: { text: "Short clean modern UI whoosh transition, airy, subtle, for a tech product video", seconds: 1 },
  click: { text: "Soft crisp mouse click, minimal UI tap, clean", seconds: 0.5 },
  pago: { text: "Pleasant bright payment success chime, two soft notes rising, modern fintech app notification", seconds: 1.2 },
  logo: { text: "Deep cinematic bass hit with a soft shimmering tail, modern logo reveal", seconds: 2.5 },
  pop: { text: "Light satisfying UI pop, a card appearing on screen, soft and clean", seconds: 0.6 },
};

async function post(path, body) {
  const res = await fetch(`https://api.elevenlabs.io${path}`, {
    method: "POST",
    headers: { "xi-api-key": KEY, "content-type": "application/json", accept: "audio/mpeg" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path} ${res.status}: ${(await res.text()).slice(0, 400)}`);
  return Buffer.from(await res.arrayBuffer());
}

const onlyFx = process.argv[2] === "efectos";
const onlyMusic = process.argv[2] === "musica";
const onlyVideo = process.argv[3]; // node musica.mjs musica conductor
if (!onlyFx) {
  mkdirSync(join(HERE, "public", "musica"), { recursive: true });
  for (const [video, m] of Object.entries(MUSIC)) {
    if (onlyVideo && video !== onlyVideo) continue;
    const audio = await post("/v1/music?output_format=mp3_44100_192", {
      prompt: m.prompt,
      music_length_ms: m.seconds * 1000,
      force_instrumental: true,
    });
    writeFileSync(join(HERE, "public", "musica", `${video}.mp3`), audio);
    console.log(`✓ música ${video} (${m.seconds} s)`);
  }
}
mkdirSync(join(HERE, "public", "sfx"), { recursive: true });
if (!onlyMusic) for (const [name, fx] of Object.entries(SFX)) {
  const audio = await post("/v1/sound-generation?output_format=mp3_44100_128", {
    text: fx.text,
    duration_seconds: fx.seconds,
    prompt_influence: 0.6,
  });
  writeFileSync(join(HERE, "public", "sfx", `${name}.mp3`), audio);
  console.log(`✓ efecto ${name}`);
}
