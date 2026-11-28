import type { ReactNode } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import guiones from "../guiones.json";
import boxes from "../public/capturas/capturas.json";
import duraciones from "./duraciones.json";
import { BrowserScene, EndCard, KioskScene, PhotoScene, ramp, SplitPhotoScene, type Rect } from "./components";
import { C, fontFamily, FPS } from "./theme";

export type VideoId = "anunciante" | "estacionamiento" | "conductor";

type SceneDef = {
  id: string;
  /** Extra seconds of picture after the voice line. */
  extra?: number;
  render: (caption: string) => ReactNode;
};

const LEAD = 0.35;
const TAIL = 0.75;
const FADE = 10;

const box = (name: string, fallback: Rect): Rect => (boxes as Record<string, Rect>)[name] ?? fallback;

// ─── Scene tables ──────────────────────────────────────────────────────────

const SCENES: Record<VideoId, SceneDef[]> = {
  anunciante: [
    {
      id: "gancho",
      extra: 0.6,
      render: (t) => <PhotoScene src="landing/kiosco-anuncio.webp" caption={t} eyebrow="cobten para anunciantes" focus={[0.74, 0.4]} zoom={[1.05, 1.2]} />,
    },
    {
      id: "atencion",
      extra: 0.3,
      render: (t) => (
        <>
          {/* "Un espectacular se ve de reojo." */}
          <Sequence durationInFrames={96}>
            <PhotoScene src="landing/ciudad-noche.webp" caption={"Un espectacular\nse ve de reojo."} focus={[0.5, 0.35]} zoom={[1.0, 1.08]} />
          </Sequence>
          <Sequence from={86}>
            <Fade>
              <SplitPhotoScene src="landing/marca-audiencia.webp" caption={t} eyebrow="Atención real" />
            </Fade>
          </Sequence>
        </>
      ),
    },
    {
      id: "subir",
      extra: 2.6,
      render: (t) => {
        const tr = box("tramo", { x: 201, y: 839, w: 706, h: 64 });
        const cy = tr.y + tr.h / 2;
        return (
          <BrowserScene
            caption={t}
            eyebrow="1 · Tu video"
            url="app.cobten.com/anunciantes/campanas/nueva"
            shots={[
              { src: "capturas/a-2-video.png", from: 0 },
              { src: "capturas/a-3-tramo.png", from: 36 },
              { src: "capturas/a-4-tramo-movido.png", from: 118 },
              { src: "capturas/a-5-listo.png", from: 175 },
            ]}
            camera={[
              { at: 46, focus: { x: tr.x - 40, y: tr.y - 330, w: tr.w + 80, h: 420 } },
              { at: 172, focus: null },
            ]}
            cursor={[
              { at: 70, x: tr.x + tr.w * 0.6, y: cy + 90 },
              { at: 88, x: tr.x + tr.w * 0.25, y: cy, click: true },
              { at: 116, x: tr.x + tr.w * 0.55, y: cy },
              { at: 150, x: 1000, y: 700 },
            ]}
          />
        );
      },
    },
    {
      id: "pantallas",
      extra: 2.2,
      render: (t) => {
        const r = box("resumen", { x: 952, y: 253, w: 320, h: 438 });
        return (
          <BrowserScene
            caption={t}
            eyebrow="2 · Pantallas y precio"
            url="app.cobten.com/anunciantes/campanas/nueva"
            shots={[{ src: "capturas/a-6-pantallas.png", from: 0 }]}
            camera={[
              { at: 24, focus: { x: 150, y: 330, w: 770, h: 300 } },
              { at: 120, focus: { x: r.x - 20, y: r.y - 10, w: r.w + 40, h: r.h + 20 } },
            ]}
            cursor={[
              { at: 40, x: 600, y: 600 },
              { at: 62, x: 857, y: 404, click: true },
              { at: 110, x: 1000, y: 560 },
            ]}
          />
        );
      },
    },
    {
      id: "publicar",
      extra: 2.4,
      render: (t) => {
        const p = box("publicar", { x: 797, y: 622, w: 98, h: 48 });
        return (
          <>
            <Sequence durationInFrames={62}>
              <BrowserScene
                caption={t}
                eyebrow="3 · Publica"
                url="app.cobten.com/anunciantes/campanas/nueva"
                shots={[{ src: "capturas/a-8-revision.png", from: 0 }]}
                camera={[{ at: 6, focus: { x: p.x - 640, y: p.y - 420, w: 760, h: 500 } }]}
                cursor={[
                  { at: 18, x: p.x - 200, y: p.y - 120 },
                  { at: 40, x: p.x + p.w / 2, y: p.y + p.h / 2, click: true },
                ]}
              />
            </Sequence>
            <Sequence from={56}>
              <Fade>
                <KioskScene caption={t} eyebrow="Al aire" captionDelay={-60} night adStart={30} />
              </Fade>
            </Sequence>
          </>
        );
      },
    },
    {
      id: "resultados",
      extra: 1.6,
      render: (t) => (
        <BrowserScene
          caption={t}
          eyebrow="4 · Resultados"
          url="app.cobten.com/anunciantes/campanas"
          shots={[{ src: "capturas/a-campana.png", from: 0 }]}
          overlays={[{ box: box("preview", { x: 0, y: 0, w: 0, h: 0 }), src: "anuncio-cafe.mp4", startFrom: 60 }]}
          camera={[{ at: 22, focus: { x: 160, y: 215, w: 760, h: 250 } }]}
        />
      ),
    },
    { id: "cierre", extra: 1.2, render: () => <EndCard line="Prueba gratis como anunciante" /> },
  ],

  estacionamiento: [
    {
      id: "problema",
      extra: 0.6,
      render: (t) => <PhotoScene src="landing/estacionamiento-plaza.webp" caption={t} eyebrow="cobten para estacionamientos" focus={[0.45, 0.55]} />,
    },
    {
      id: "codi",
      extra: 1.4,
      render: (t) => <KioskScene caption={t} eyebrow="Cobro con CoDi" paidAt={110} zoomTo="qr" adStart={0} />,
    },
    {
      id: "pantalla",
      extra: 0.8,
      render: (t) => <PhotoScene src="landing/detalle-hardware.webp" caption={t} focus={[0.66, 0.4]} zoom={[1.02, 1.12]} />,
    },
    {
      id: "ingresos",
      extra: 1.6,
      render: (t) => (
        <>
          <Sequence durationInFrames={96}>
            <KioskScene caption={t} eyebrow="Ingreso extra" adStart={150} />
          </Sequence>
          <Sequence from={90}>
            <Fade>
              <BrowserScene
                caption={t}
                eyebrow="Ingreso extra"
                captionDelay={-60}
                url="app.cobten.com/host/ingresos"
                shots={[{ src: "capturas/h-2-ingresos.png", from: 0 }]}
                camera={[
                  { at: 10, focus: { x: 160, y: 225, w: 760, h: 200 } },
                  { at: 80, focus: { x: 430, y: 495, w: 300, h: 130 } },
                ]}
              />
            </Fade>
          </Sequence>
        </>
      ),
    },
    {
      id: "panel",
      extra: 1.6,
      render: (t) => (
        <BrowserScene
          caption={t}
          eyebrow="Tu panel"
          url="app.cobten.com/host"
          shots={[
            { src: "capturas/h-1-resumen.png", from: 0 },
            { src: "capturas/h-4-anuncios.png", from: 140 },
          ]}
          camera={[
            { at: 20, focus: { x: 160, y: 470, w: 1120, h: 400 } },
            { at: 130, focus: null },
            { at: 160, focus: { x: 440, y: 160, w: 560, h: 330 } },
          ]}
          cursor={[
            { at: 175, x: 980, y: 500 },
            { at: 200, x: 720, y: 381, click: true },
          ]}
        />
      ),
    },
    { id: "cierre", extra: 1.2, render: () => <EndCard line="Gana con tu máquina de cobro" /> },
  ],

  conductor: [
    {
      id: "efectivo",
      extra: 0.6,
      render: (t) => <SplitPhotoScene src="landing/maquina-cobro.webp" caption={t} eyebrow="Paga tu estacionamiento" />,
    },
    {
      id: "escanea",
      extra: 1.4,
      render: (t) => <KioskScene caption={t} eyebrow="1 · Escanea" zoomTo="qr" adStart={90} />,
    },
    {
      id: "confirma",
      extra: 1,
      render: (t) => <SplitPhotoScene src="landing/paso-confirma.webp" caption={t} eyebrow="2 · Confirma" side="left" />,
    },
    {
      id: "sal",
      extra: 1.2,
      render: (t) => (
        <SplitPhotoScene src="landing/paso-sal.webp" caption={t} eyebrow="3 · Sal">
          <PaidBadge />
        </SplitPhotoScene>
      ),
    },
    { id: "cierre", extra: 1.2, render: () => <EndCard line="Paga tu estacionamiento con CoDi" /> },
  ],
};

// ─── Timeline ──────────────────────────────────────────────────────────────

type Timed = { def: SceneDef; caption: string; voiceSec: number; from: number; frames: number };

export function timeline(video: VideoId): { scenes: Timed[]; total: number } {
  const lines = (guiones as Record<VideoId, { id: string; texto: string }[]>)[video];
  const durs = (duraciones as unknown as Record<VideoId, Record<string, number>>)[video] ?? {};
  let from = 0;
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
  const { scenes } = timeline(video);
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      {scenes.map((s, i) => (
        <Sequence key={s.def.id} from={s.from} durationInFrames={s.frames + (i < scenes.length - 1 ? FADE : 0)}>
          {i === 0 ? s.def.render(s.caption) : <Fade>{s.def.render(s.caption)}</Fade>}
        </Sequence>
      ))}
      {scenes.map((s) => (
        <Sequence key={`voz-${s.def.id}`} from={s.from + Math.round(LEAD * FPS)}>
          <Audio src={staticFile(`voz/${video}/${s.def.id}.mp3`)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}

function Fade({ children }: { children: ReactNode }) {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: ramp(frame, 0, FADE) }}>{children}</AbsoluteFill>;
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
