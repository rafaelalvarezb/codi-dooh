/**
 * Renders the explainer videos to ../public/landing (plus a poster .jpg).
 *
 *   node render.mjs                 → the 3 videos
 *   node render.mjs anunciante      → one
 *   BORRADOR=1 node render.mjs      → half size, to out/ (quick review)
 *
 * Uses the installed Google Chrome (Remotion's bundled shell may not start on
 * every Mac); override with CHROME=/path/to/chrome.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, renameSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const FFMPEG = createRequire(join(HERE, "..", "package.json"))("ffmpeg-static");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const DRAFT = !!process.env.BORRADOR;
const NAMES = { anunciante: "anunciantes", estacionamiento: "estacionamientos", conductor: "conductor" };
const only = process.argv[2];
const outDir = DRAFT ? join(HERE, "out") : join(HERE, "..", "public", "landing");
mkdirSync(outDir, { recursive: true });

for (const [id, name] of Object.entries(NAMES)) {
  if (only && id !== only) continue;
  const mp4 = join(outDir, `experiencia-${name}.mp4`);
  const common = ["src/index.ts", id, `--browser-executable=${CHROME}`];
  execFileSync(
    "npx",
    ["remotion", "render", ...common, mp4, "--codec=h264", `--crf=${DRAFT ? 28 : 23}`, "--audio-codec=aac", "--pixel-format=yuv420p", "--color-space=bt709", "--audio-bitrate=128k", ...(DRAFT ? ["--scale=0.5"] : []), "--log=error"],
    { cwd: HERE, stdio: "inherit" },
  );
  // Normalize loudness (−16 LUFS, peaks under −1.5 dB) and move the index to
  // the front so the page can start playing while it downloads.
  const tmp = mp4.replace(/\.mp4$/, ".tmp.mp4");
  execFileSync(FFMPEG, [
    "-y", "-loglevel", "error", "-i", mp4,
    "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "160k",
    "-movflags", "+faststart", tmp,
  ]);
  renameSync(tmp, mp4);
  // Poster: a frame from the first scene, once the caption is in.
  execFileSync(
    "npx",
    ["remotion", "still", ...common, join(outDir, `experiencia-${name}.jpg`), "--frame=45", "--image-format=jpeg", "--jpeg-quality=82", ...(DRAFT ? ["--scale=0.5"] : []), "--log=error"],
    { cwd: HERE, stdio: "inherit" },
  );
  console.log("✓", mp4);
}
