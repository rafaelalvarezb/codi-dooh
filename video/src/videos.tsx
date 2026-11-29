import type { ReactNode } from "react";
import { AbsoluteFill, Audio, getStaticFiles, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import guiones from "../guiones.json";
import boxes from "../public/capturas/capturas.json";
import duraciones from "./duraciones.json";
import { ClipScene, EndCard, Intro, KioskScene, MontageScene, PhotoScene, ramp, SceneFrames, SplitPhotoScene, StatHero, ZoomIn, type Rect } from "./components";
import { C, fontFamily, FPS } from "./theme";

export type VideoId = "anunciante" | "estacionamiento" | "conductor";

type SceneDef = {
  id: string;
  /** Extra seconds of picture after the voice line. */
  extra?: number;
  render: (caption: string) => ReactNode;
};

/** Cut like an ad: the voice starts right away, little air after each line. */
const LEAD = 0.15;
const TAIL = 0.3;
const FADE = 10;

const box = (name: string, fallback: Rect): Rect => (boxes as Record<string, Rect>)[name] ?? fallback;

/** True when public/<path> exists (clips and music are optional). */
const has = (path: string) => getStaticFiles().some((f) => f.name === path);

/** A Higgsfield clip when public/clips/<name>.mp4 exists, else the still photo. */
function ClipOrPhoto(props: { clip: string; photo: string; caption: string; eyebrow?: string; focus?: [number, number]; zoom?: [number, number] }) {
  return has(`clips/${props.clip}.mp4`) ? (
    <ClipScene src={`clips/${props.clip}.mp4`} caption={props.caption} eyebrow={props.eyebrow} />
  ) : (
    <PhotoScene src={props.photo} caption={props.caption} eyebrow={props.eyebrow} focus={props.focus} zoom={props.zoom} />
  );
}

/** Where the generated clips get interesting (frames into the 5 s clip). */
const HARDWARE_FROM = 24;
const SALIDA_FROM = 68;

/** Opener length per video (frames); 0 = none. */
const INTRO: Record<VideoId, number> = { anunciante: 0, estacionamiento: 0, conductor: 0 };

// ─── Scene tables ──────────────────────────────────────────────────────────

const SCENES: Record<VideoId, SceneDef[]> = {
  anunciante: [
    {
      id: "reojo",
      extra: 0.2,
      render: (t) => <ClipOrPhoto clip="ciudad-noche" photo="landing/ciudad-noche.webp" caption={t} focus={[0.5, 0.35]} zoom={[1.0, 1.08]} />,
    },
    {
      id: "esta",
      extra: 0.5,
      render: (t) =>
        has("clips/kiosco-anuncio.mp4") ? (
          <ClipScene src="clips/kiosco-anuncio.mp4" caption={t} hero startFrom={40} zoom={[1.05, 1.2]} />
        ) : (
          <PhotoScene src="landing/kiosco-anuncio.webp" caption={t} focus={[0.74, 0.4]} zoom={[1.05, 1.2]} />
        ),
    },
    {
      id: "cobro",
      extra: 0.3,
      render: (t) => (
        <SplitPhotoScene
          src="landing/marca-audiencia.webp"
          clip={has("clips/marca-audiencia.mp4") ? "clips/marca-audiencia.mp4" : undefined}
          caption={t}
          eyebrow="cobten para anunciantes"
          night
        />
      ),
    },
    {
      id: "publica",
      extra: 1.4,
      render: () => {
        const tr = box("tramo", { x: 201, y: 839, w: 706, h: 64 });
        const r = box("resumen", { x: 952, y: 253, w: 320, h: 438 });
        const p = box("publicar", { x: 797, y: 622, w: 98, h: 48 });
        return (
          <MontageScene
            items={[
              { shot: "capturas/a-3-tramo.png", focus: { x: tr.x - 20, y: tr.y - 410, w: tr.w + 40, h: 300 }, word: "Sube" },
              { shot: "capturas/a-6-pantallas.png", focus: { x: 150, y: r.y, w: r.x + r.w - 150, h: r.h }, word: "Elige" },
              { shot: "capturas/a-8-revision.png", focus: { x: p.x - 560, y: p.y - 380, w: 700, h: 460 }, word: "Publica", click: { x: p.x + p.w / 2, y: p.y + p.h / 2 } },
            ]}
            tail={<KioskScene caption={"En minutos, *al aire.*"} night adStart={30} flyIn />}
          />
        );
      },
    },
    {
      id: "mide",
      extra: 0.6,
      render: (t) => <StatHero value={57} caption={t} eyebrow="Ejemplo · campaña de 7 días" backdrop="capturas/a-campana.png" />,
    },
    { id: "cierre", extra: 1.4, render: (t) => <EndCard line={t} cta="Pruébalo gratis en" /> },
  ],

  estacionamiento: [
    {
      id: "hook",
      extra: 0.3,
      render: (t) => <ClipOrPhoto clip="estacionamiento-plaza" photo="landing/estacionamiento-plaza.webp" caption={t} focus={[0.45, 0.55]} />,
    },
    {
      id: "hasta",
      extra: 0.9,
      render: (t) =>
        has("clips/detalle-hardware.mp4") ? (
          <ClipScene src="clips/detalle-hardware.mp4" caption={t} hero startFrom={HARDWARE_FROM} zoom={[1.0, 1.1]} />
        ) : (
          <PhotoScene src="landing/detalle-hardware.webp" caption={t} focus={[0.66, 0.4]} zoom={[1.02, 1.12]} />
        ),
    },
    {
      id: "codi",
      extra: 0.3,
      render: (t) => (
        <SplitPhotoScene
          src="landing/paso-escanea.webp"
          clip={has("clips/paso-escanea.mp4") ? "clips/paso-escanea.mp4" : undefined}
          caption={t}
          eyebrow="cobten para estacionamientos"
          night
        />
      ),
    },
    {
      id: "anuncios",
      extra: 0.6,
      render: (t) => <KioskScene caption={t} night adStart={30} flyIn />,
    },
    {
      id: "setenta",
      extra: 0.8,
      render: (t) => <StatHero value={70} suffix="%" caption={t} eyebrow="Tu parte de cada anuncio" backdrop="capturas/h-2-ingresos.png" />,
    },
    {
      id: "panel",
      extra: 0.2,
      render: () => (
        <MontageScene
          items={[
            { shot: "capturas/h-2-ingresos.png", focus: { x: 168, y: 232, w: 1104, h: 190 }, word: "Ingresos" },
            { shot: "capturas/h-1-resumen.png", focus: { x: 168, y: 420, w: 1104, h: 460 }, word: "Cobros" },
            { shot: "capturas/h-4-anuncios.png", focus: { x: 168, y: 210, w: 1104, h: 234 }, word: "Tu anuncio, gratis", click: { x: 720, y: 381 } },
          ]}
        />
      ),
    },
    { id: "cierre", extra: 1.4, render: (t) => <EndCard line={t} cta="Agenda una demo en" /> },
  ],

  conductor: [
    {
      id: "efectivo",
      extra: 0.3,
      render: (t) => (
        <SplitPhotoScene
          src="landing/paso-sal.webp"
          clip={has("clips/paso-sal.mp4") ? "clips/paso-sal.mp4" : undefined}
          caption={t}
          eyebrow="cobten para conductores"
          night
        />
      ),
    },
    {
      id: "escanea",
      extra: 0.6,
      render: (t) => <KioskScene caption={t} zoomTo="qr" adStart={90} />,
    },
    {
      id: "paga",
      extra: 0.3,
      render: (t) => (
        <SplitPhotoScene
          src="landing/paso-confirma.webp"
          clip={has("clips/paso-confirma.mp4") ? "clips/paso-confirma.mp4" : undefined}
          caption={t}
          side="left"
          night
        />
      ),
    },
    {
      id: "listo",
      extra: 0.7,
      render: (t) => <KioskScene caption={t} paidAt={6} adStart={60} />,
    },
    {
      id: "sal",
      extra: 0.9,
      render: (t) =>
        has("clips/salida.mp4") ? (
          <ClipScene src="clips/salida.mp4" caption={t} hero startFrom={SALIDA_FROM} zoom={[1.0, 1.08]} />
        ) : (
          <SplitPhotoScene src="landing/paso-sal.webp" caption={t} night>
            <PaidBadge />
          </SplitPhotoScene>
        ),
    },
    { id: "cierre", extra: 1.4, render: (t) => <EndCard line={t} /> },
  ],
};

// ─── Timeline ──────────────────────────────────────────────────────────────

type Timed = { def: SceneDef; caption: string; voiceSec: number; from: number; frames: number };

export function timeline(video: VideoId): { scenes: Timed[]; total: number } {
  const lines = (guiones as Record<VideoId, { id: string; texto: string }[]>)[video];
  const durs = (duraciones as unknown as Record<VideoId, Record<string, number>>)[video] ?? {};
  let from = INTRO[video];
  const scenes = SCENES[video].map((def) => {
    const line = lines.find((l) => l.id === def.id);
    if (!line) throw new Error(`Falta la línea ${video}/${def.id} en guiones.json`);
    const voiceSec = durs[def.id] ?? 3;
    const frames = Math.round((LEAD + voiceSec + TAIL + (def.extra ?? 0)) * FPS);
    const t = { def, caption: line.texto, voiceSec, from, frames };
    from += frames;
    return t;
  });
  return { scenes, total: from };
}

export function Explainer({ video }: { video: VideoId }) {
  const { scenes, total } = timeline(video);
  const music = `musica/${video}.mp3`;
  // Voice windows (frames) to duck the music under Alejandro.
  const voice = scenes.map((s) => [s.from + Math.round(LEAD * FPS), s.from + Math.round((LEAD + s.voiceSec) * FPS)] as const);
  const endStart = scenes[scenes.length - 1].from;
  const musicVolume = (f: number) => {
    const talking = Math.max(0, ...voice.map(([a, b]) => Math.min(ramp(f, a - 8, a), 1 - ramp(f, b, b + 10))));
    const base = f >= endStart ? 0.75 : 0.45;
    const fadeIn = ramp(f, 0, 10);
    const fadeOut = 1 - ramp(f, total - 24, total);
    return interpolate(talking, [0, 1], [base, 0.15]) * fadeIn * fadeOut;
  };
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      {INTRO[video] > 0 ? (
        <Sequence durationInFrames={INTRO[video] + FADE}>
          <Intro />
        </Sequence>
      ) : null}
      {scenes.map((s, i) => (
        <Sequence key={s.def.id} from={s.from} durationInFrames={s.frames + (i < scenes.length - 1 ? FADE : 0)}>
          <SceneFrames.Provider value={s.frames + (i < scenes.length - 1 ? FADE : 0)}>
            {i === 0 && INTRO[video] === 0 ? s.def.render(s.caption) : <ZoomIn>{s.def.render(s.caption)}</ZoomIn>}
          </SceneFrames.Provider>
        </Sequence>
      ))}
      {scenes.map((s) => (
        <Sequence key={`voz-${s.def.id}`} from={s.from + Math.round(LEAD * FPS)}>
          <Audio src={staticFile(`voz/${video}/${s.def.id}.mp3`)} />
        </Sequence>
      ))}
      {has(music) ? <Audio src={staticFile(music)} volume={musicVolume} /> : null}
    </AbsoluteFill>
  );
}

function PaidBadge() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = ramp(frame, 0.4 * fps, 0.4 * fps + 14);
  return (
    <div
      style={{
        position: "absolute",
        left: 40,
        right: 40,
        bottom: 40,
        padding: "26px 30px",
        borderRadius: 26,
        background: "rgba(255,255,255,0.96)",
        display: "flex",
        alignItems: "center",
        gap: 22,
        fontFamily,
        transform: `translateY(${(1 - p) * 40}px)`,
        opacity: p,
        boxShadow: "0 30px 60px -20px rgba(0,0,0,0.4)",
      }}
    >
      <div style={{ width: 64, height: 64, borderRadius: 32, background: C.goSoft, display: "grid", placeItems: "center" }}>
        <svg viewBox="0 0 24 24" width="34" height="34">
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke={C.go} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div>
        <div style={{ fontSize: 34, fontWeight: 600, letterSpacing: "-0.03em", color: C.ink }}>Pago recibido</div>
        <div style={{ fontSize: 24, color: C.muted, marginTop: 4 }}>Ya puedes salir del estacionamiento</div>
      </div>
    </div>
  );
}
