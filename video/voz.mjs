/**
 * Generates the voice-over: one audio file per line of guiones.json.
 *
 *   node voz.mjs            → all videos
 *   node voz.mjs anunciante → one video
 *
 * With ELEVENLABS_API_KEY (read from ../.env.local or the environment) it uses
 * ElevenLabs (ELEVENLABS_VOICE_ID picks the voice). Without it, the macOS
 * "Paulina" voice, as a draft. Writes public/voz/<video>/<id>.* and
 * src/duraciones.json (seconds per line), which sets each scene's length.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(HERE, "..", "package.json"));
const FFMPEG = require("ffmpeg-static");

function loadEnv(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
loadEnv(join(HERE, "..", ".env.local"));

const KEY = process.env.ELEVENLABS_API_KEY;
// Default: a multilingual library voice; override with ELEVENLABS_VOICE_ID.
const VOICE = process.env.ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb";
const MODEL = process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2";

const guiones = JSON.parse(readFileSync(join(HERE, "guiones.json"), "utf8"));
const only = process.argv[2];
const durFile = join(HERE, "src", "duraciones.json");
const durations = existsSync(durFile) ? JSON.parse(readFileSync(durFile, "utf8")) : {};

function seconds(file) {
  try {
    execFileSync(FFMPEG, ["-i", file], { stdio: "pipe" });
  } catch (e) {
    const m = String(e.stderr).match(/Duration: (\d+):(\d+):([\d.]+)/);
    if (m) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  }
  throw new Error(`No pude leer la duración de ${file}`);
}

async function eleven(text, out) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": KEY, "content-type": "application/json", accept: "audio/mpeg" },
    body: JSON.stringify({
      text,
      model_id: MODEL,
      language_code: "es",
      voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true },
    }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
}

function macSay(text, out) {
  const aiff = out.replace(/\.\w+$/, ".aiff");
  execFileSync("say", ["-v", "Paulina", "-r", "178", "-o", aiff, text]);
  execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-i", aiff, "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "128k", out]);
  rmSync(aiff);
}

console.log(KEY ? `Voz: ElevenLabs (${VOICE})` : "Voz: borrador con Paulina (macOS). Pon ELEVENLABS_API_KEY en .env.local para la final.");
for (const [video, lines] of Object.entries(guiones)) {
  if (only && video !== only) continue;
  const dir = join(HERE, "public", "voz", video);
  mkdirSync(dir, { recursive: true });
  durations[video] = {};
  for (const line of lines) {
    const out = join(dir, `${line.id}.mp3`);
    if (KEY) await eleven(line.voz, out);
    else macSay(line.voz, out);
    durations[video][line.id] = Math.round(seconds(out) * 100) / 100;
    console.log(`  ${video}/${line.id}: ${durations[video][line.id]} s`);
  }
}
durations._fuente = KEY ? "elevenlabs" : "borrador";
writeFileSync(durFile, JSON.stringify(durations, null, 2) + "\n");
