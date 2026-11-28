/**
 * Voice casting: finds Mexican-Spanish voices in the ElevenLabs library and
 * records the same line with each, so we can pick one by ear.
 *
 *   node voces.mjs [cuántas=6]
 *
 * Writes out/muestras/<n>-<nombre>.mp3 and out/muestras/voces.json (ids).
 * Then set ELEVENLABS_VOICE_ID in ../.env.local and run `node voz.mjs`.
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
if (!KEY) {
  console.error("Falta ELEVENLABS_API_KEY en .env.local");
  process.exit(1);
}
const howMany = Number(process.argv[2]) || 6;
const LINE = "Tu anuncio, frente a alguien que no se va a ir. Con cobten sabes cuántas personas pagaron con Codi mientras pasaba tu anuncio.";
const OUT = join(HERE, "out", "muestras");
mkdirSync(OUT, { recursive: true });

const api = (path, init = {}) =>
  fetch(`https://api.elevenlabs.io${path}`, { ...init, headers: { "xi-api-key": KEY, "content-type": "application/json", ...(init.headers ?? {}) } });

const res = await api(`/v1/shared-voices?page_size=40&language=es&accent=mexican&sort=usage_character_count_1y`);
if (!res.ok) throw new Error(`shared-voices ${res.status}: ${(await res.text()).slice(0, 300)}`);
const { voices = [] } = await res.json();
const picks = voices
  .filter((v) => ["narrative_story", "informative_educational", "advertisement", "conversational", "social_media"].includes(v.use_case) || !v.use_case)
  .slice(0, howMany);
if (picks.length === 0) throw new Error("No encontré voces mexicanas en la biblioteca.");

const list = [];
for (const [i, v] of picks.entries()) {
  const tts = await api(`/v1/text-to-speech/${v.voice_id}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { accept: "audio/mpeg" },
    body: JSON.stringify({ text: LINE, model_id: "eleven_multilingual_v2", language_code: "es" }),
  });
  if (!tts.ok) {
    console.log(`  ✗ ${v.name}: ${tts.status}`);
    continue;
  }
  const file = join(OUT, `${i + 1}-${v.name.replace(/[^\w-]+/g, "_").slice(0, 40)}.mp3`);
  writeFileSync(file, Buffer.from(await tts.arrayBuffer()));
  list.push({ n: i + 1, name: v.name, voice_id: v.voice_id, gender: v.gender, age: v.age, use_case: v.use_case, file });
  console.log(`  ${i + 1}. ${v.name} (${v.gender ?? "?"}, ${v.age ?? "?"}) → ${file}`);
}
writeFileSync(join(OUT, "voces.json"), JSON.stringify(list, null, 2));
