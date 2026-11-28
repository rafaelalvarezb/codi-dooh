import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  OffthreadVideo,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { C, fontFamily } from "./theme";

const ease = Easing.bezier(0.2, 0.7, 0.2, 1);
const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

export function useSpring(delay = 0, damping = 200) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping } });
}

/** Smooth 0→1 between two frames. */
export function ramp(frame: number, from: number, to: number, easing = easeInOut) {
  return interpolate(frame, [from, to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });
}

// ─── Brand ─────────────────────────────────────────────────────────────────

export function CobtenSymbol({ size, tone = "ink" }: { size: number; tone?: "ink" | "white" }) {
  const ink = tone === "white" ? "#fff" : C.ink;
  return (
    <svg viewBox="0 0 140 108" style={{ height: size, width: "auto" }} aria-hidden>
      <rect x="6" y="6" width="128" height="96" rx="24" fill={tone === "white" ? "transparent" : "#fff"} stroke={ink} strokeWidth="12" />
      <rect x="23" y="23" width="70" height="62" rx="8" fill={ink} />
      <rect x="101" y="67" width="18" height="18" rx="4" fill={C.go} />
    </svg>
  );
}

export function CobtenLogo({ size, tone = "ink" }: { size: number; tone?: "ink" | "white" }) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: size * 0.32,
        fontFamily,
        fontWeight: 600,
        fontSize: size,
        letterSpacing: "-0.055em",
        lineHeight: 1,
        color: tone === "white" ? "#fff" : C.ink,
      }}
    >
      <CobtenSymbol size={size * 1.05} tone={tone} />
      <span style={{ transform: `translateY(-${size * 0.03}px)` }}>cobten</span>
    </div>
  );
}

// ─── Text ──────────────────────────────────────────────────────────────────

/** Headline that rises in line by line. */
export function Caption({
  text,
  tone = "ink",
  size = 64,
  delay = 4,
  style,
}: {
  text: string;
  tone?: "ink" | "white";
  size?: number;
  delay?: number;
  style?: CSSProperties;
}) {
  const frame = useCurrentFrame();
  const lines = text.split("\n");
  return (
    <div
      style={{
        fontFamily,
        fontWeight: 600,
        fontSize: size,
        lineHeight: 1.08,
        letterSpacing: "-0.035em",
        whiteSpace: "nowrap",
        color: tone === "white" ? "#fff" : C.ink,
        ...style,
      }}
    >
      {lines.map((line, i) => {
        const p = ramp(frame, delay + i * 5, delay + i * 5 + 16, ease);
        return (
          <div key={i} style={{ overflow: "hidden", paddingBottom: size * 0.08 }}>
            <div style={{ transform: `translateY(${(1 - p) * 100}%)`, opacity: p }}>{line}</div>
          </div>
        );
      })}
    </div>
  );
}

export function Eyebrow({ children, tone = "ink", delay = 0 }: { children: ReactNode; tone?: "ink" | "white"; delay?: number }) {
  const frame = useCurrentFrame();
  const p = ramp(frame, delay, delay + 14, ease);
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        fontFamily,
        fontSize: 22,
        fontWeight: 500,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
        color: tone === "white" ? "rgba(255,255,255,0.7)" : C.muted,
        opacity: p,
      }}
    >
      <span style={{ width: 10, height: 10, borderRadius: 3, background: C.go }} />
      {children}
    </div>
  );
}

// ─── Scenes ────────────────────────────────────────────────────────────────

/** Full-bleed photo with a slow push-in and a caption at the bottom. */
export function PhotoScene({
  src,
  caption,
  eyebrow,
  focus = [0.5, 0.5],
  zoom = [1.04, 1.14],
  fit = "cover",
}: {
  src: string;
  caption: string;
  eyebrow?: string;
  focus?: [number, number];
  zoom?: [number, number];
  fit?: "cover";
}) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const s = interpolate(frame, [0, durationInFrames], zoom);
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <Img
        src={staticFile(src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: fit,
          objectPosition: `${focus[0] * 100}% ${focus[1] * 100}%`,
          transform: `scale(${s})`,
          transformOrigin: `${focus[0] * 100}% ${focus[1] * 100}%`,
        }}
      />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.72) 100%)" }} />
      <div style={{ position: "absolute", left: 120, right: 120, bottom: 110 }}>
        {eyebrow ? (
          <div style={{ marginBottom: 22 }}>
            <Eyebrow tone="white">{eyebrow}</Eyebrow>
          </div>
        ) : null}
        <Caption text={caption} tone="white" size={76} />
      </div>
    </AbsoluteFill>
  );
}

/** Portrait photo as a card on one side, caption on the other. */
export function SplitPhotoScene({
  src,
  caption,
  eyebrow,
  side = "right",
  night = false,
  children,
}: {
  src: string;
  caption: string;
  eyebrow?: string;
  side?: "left" | "right";
  night?: boolean;
  children?: ReactNode;
}) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const enter = useSpring(0);
  const s = interpolate(frame, [0, durationInFrames], [1.02, 1.1]);
  const tone = night ? "white" : "ink";
  const card = (
    <div
      style={{
        width: 690,
        height: 860,
        borderRadius: 36,
        overflow: "hidden",
        position: "relative",
        boxShadow: "0 50px 120px -40px rgba(0,0,0,0.45)",
        transform: `translateY(${(1 - enter) * 60}px)`,
        opacity: enter,
      }}
    >
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${s})` }} />
      {children}
    </div>
  );
  return (
    <AbsoluteFill
      style={{
        background: night ? C.night : C.bg,
        flexDirection: side === "right" ? "row" : "row-reverse",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 130px",
      }}
    >
      <div style={{ width: 860 }}>
        {eyebrow ? (
          <div style={{ marginBottom: 28 }}>
            <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
          </div>
        ) : null}
        <Caption text={caption} tone={tone} size={62} />
      </div>
      {card}
    </AbsoluteFill>
  );
}

// ─── Browser window with a camera ──────────────────────────────────────────

export type Rect = { x: number; y: number; w: number; h: number };
export type Shot = { src: string; from: number };
export type CamKey = { at: number; focus: Rect | null };
export type CursorKey = { at: number; x: number; y: number; click?: boolean };
export type VideoOverlay = { box: Rect; src: string; startFrom?: number };

const CSS_W = 1440;
const CSS_H = 900;
const BAR = 46;

/**
 * A browser window showing 1440×900 captures. `shots` crossfade over time;
 * `camera` zooms to a rect (in capture CSS px); `cursor` moves and clicks.
 */
export function BrowserScene({
  shots,
  caption,
  eyebrow,
  url = "app.cobten.com",
  camera = [],
  cursor = [],
  overlays = [],
  width = 1340,
  captionDelay = 4,
}: {
  shots: Shot[];
  caption: string;
  eyebrow?: string;
  url?: string;
  camera?: CamKey[];
  cursor?: CursorKey[];
  overlays?: VideoOverlay[];
  width?: number;
  captionDelay?: number;
}) {
  const frame = useCurrentFrame();
  const enter = useSpring(0);
  const k = width / CSS_W;
  const winH = CSS_H * k + BAR;
  const wx = (1920 - width) / 2;
  const wy = 318 + (1 - enter) * 80;

  // Camera: fit the focus rect into the area under the caption band.
  const AREA = { x: 110, y: 330, w: 1700, h: 700 };
  const target = { x: AREA.x + AREA.w / 2, y: AREA.y + AREA.h / 2 };
  const camAt = (key: CamKey) => {
    if (!key.focus) return { s: 1, tx: 0, ty: 0 };
    const s = Math.min(2.4, Math.max(1, Math.min(AREA.w / (key.focus.w * k), AREA.h / (key.focus.h * k))));
    const fx = wx + (key.focus.x + key.focus.w / 2) * k;
    const fy = wy + BAR + (key.focus.y + key.focus.h / 2) * k;
    return { s, tx: target.x - s * fx, ty: target.y - s * fy };
  };
  let cam = { s: 1, tx: 0, ty: 0 };
  for (let i = 0; i < camera.length; i++) {
    const cur = camAt(camera[i]);
    const prev = i === 0 ? { s: 1, tx: 0, ty: 0 } : camAt(camera[i - 1]);
    const p = ramp(frame, camera[i].at, camera[i].at + 28);
    if (frame >= camera[i].at) {
      cam = { s: prev.s + (cur.s - prev.s) * p, tx: prev.tx + (cur.tx - prev.tx) * p, ty: prev.ty + (cur.ty - prev.ty) * p };
    }
  }

  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})`, transformOrigin: "0 0" }}>
        <div
          style={{
            position: "absolute",
            left: wx,
            top: wy,
            width,
            height: winH,
            borderRadius: 22,
            overflow: "hidden",
            background: "#fff",
            boxShadow: "0 60px 140px -50px rgba(10,10,11,0.45), 0 0 0 1px rgba(10,10,11,0.06)",
            opacity: enter,
          }}
        >
          <div style={{ height: BAR, background: "#f6f6f7", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", padding: "0 18px", gap: 8 }}>
            {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
              <span key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />
            ))}
            <div
              style={{
                margin: "0 auto",
                height: 28,
                padding: "0 18px",
                borderRadius: 8,
                background: "#ececee",
                display: "flex",
                alignItems: "center",
                fontFamily,
                fontSize: 15,
                color: C.muted,
              }}
            >
              🔒&nbsp;{url}
            </div>
          </div>
          <div style={{ position: "relative", width, height: CSS_H * k }}>
            {shots.map((shot, i) => {
              const next = shots[i + 1];
              const visIn = i === 0 ? 1 : ramp(frame, shot.from, shot.from + 10);
              const visOut = next ? 1 - ramp(frame, next.from + 10, next.from + 11) : 1;
              const o = Math.min(visIn, visOut);
              if (o <= 0) return null;
              return (
                <Img
                  key={shot.src}
                  src={staticFile(shot.src)}
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "top", opacity: o }}
                />
              );
            })}
            {overlays.map((o, i) => (
              <div
                key={i}
                style={{ position: "absolute", left: o.box.x * k, top: o.box.y * k, width: o.box.w * k, height: o.box.h * k, background: "#000", overflow: "hidden" }}
              >
                <OffthreadVideo src={staticFile(o.src)} startFrom={o.startFrom ?? 0} muted style={{ width: "100%", height: "100%", objectFit: "contain" }} />
              </div>
            ))}
            <Cursor keys={cursor} scale={k} />
          </div>
        </div>
      </div>
      {/* Caption band: the picture never runs under the text. */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, #eff0f2 0px, #eff0f2 270px, rgba(239,240,242,0) 318px)" }} />
      <div style={{ position: "absolute", left: 110, top: 96, width: 1300 }}>
        {eyebrow ? (
          <div style={{ marginBottom: 22 }}>
            <Eyebrow>{eyebrow}</Eyebrow>
          </div>
        ) : null}
        <Caption text={caption} size={58} delay={captionDelay} />
      </div>
    </AbsoluteFill>
  );
}

function Cursor({ keys, scale }: { keys: CursorKey[]; scale: number }) {
  const frame = useCurrentFrame();
  if (keys.length === 0 || frame < keys[0].at - 8) return null;
  let x = keys[0].x;
  let y = keys[0].y;
  let clickAge = Infinity;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    const p = ramp(frame, a.at, b.at);
    if (frame >= a.at) {
      x = a.x + (b.x - a.x) * p;
      y = a.y + (b.y - a.y) * p;
    }
  }
  for (const key of keys) if (key.click && frame >= key.at) clickAge = frame - key.at;
  const appear = ramp(frame, keys[0].at - 8, keys[0].at);
  const press = clickAge < 8 ? 0.85 : 1;
  const ring = clickAge < 18 ? clickAge / 18 : 1;
  return (
    <div style={{ position: "absolute", left: x * scale, top: y * scale, opacity: appear, pointerEvents: "none" }}>
      {clickAge < 18 ? (
        <div
          style={{
            position: "absolute",
            left: -30,
            top: -30,
            width: 60,
            height: 60,
            borderRadius: 30,
            border: `3px solid ${C.accent}`,
            opacity: 1 - ring,
            transform: `scale(${0.4 + ring})`,
          }}
        />
      ) : null}
      <svg width="34" height="40" viewBox="0 0 17 20" style={{ transform: `scale(${press})`, transformOrigin: "0 0", filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.3))" }}>
        <path d="M1 1v15.5l4.2-4 2.7 6.3 2.6-1.1-2.7-6.2H14z" fill="#0a0a0b" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

// ─── Kiosk (the pay-station screen) ────────────────────────────────────────

const K_W = 1280;
const K_H = 800;
/** Ad pane of the kiosk at 1280×800 (left column, 16:9 letterboxed). */
const AD_PANE = { x: 0, y: 0, w: 860, h: 800 };

export function Kiosk({
  paidAt,
  width = 1180,
  ad = "anuncio-cafe.mp4",
  adStart = 0,
}: {
  paidAt?: number;
  width?: number;
  ad?: string;
  adStart?: number;
}) {
  const frame = useCurrentFrame();
  const k = width / K_W;
  const bezel = 34 * (width / 1180);
  const paid = paidAt === undefined ? 0 : ramp(frame, paidAt, paidAt + 8);
  return (
    <div
      style={{
        width: width + bezel * 2,
        height: K_H * k + bezel * 2,
        padding: bezel,
        borderRadius: bezel * 1.4,
        background: "linear-gradient(160deg, #2a2b2f, #111214)",
        boxShadow: "0 70px 160px -50px rgba(0,0,0,0.65), inset 0 0 0 2px rgba(255,255,255,0.06)",
      }}
    >
      <div style={{ position: "relative", width, height: K_H * k, overflow: "hidden", borderRadius: bezel * 0.35, background: "#000" }}>
        <Img src={staticFile("capturas/k-1-qr.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
        <Img src={staticFile("capturas/k-2-pagado.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: paid }} />
        <div style={{ position: "absolute", left: AD_PANE.x * k, top: AD_PANE.y * k, width: AD_PANE.w * k, height: AD_PANE.h * k, background: "#000" }}>
          <OffthreadVideo src={staticFile(ad)} startFrom={adStart} muted style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        </div>
      </div>
    </div>
  );
}

export function KioskScene({
  caption,
  eyebrow,
  paidAt,
  night = true,
  zoomTo,
  adStart,
  captionDelay = 4,
}: {
  caption: string;
  eyebrow?: string;
  paidAt?: number;
  night?: boolean;
  zoomTo?: "qr" | "ad";
  adStart?: number;
  captionDelay?: number;
}) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const enter = useSpring(0);
  const drift = interpolate(frame, [0, durationInFrames], [1, 1.04]);
  const z = zoomTo ? ramp(frame, 20, 60) * 0.7 : 0;
  const origin = zoomTo === "qr" ? "84% 30%" : "35% 30%";
  return (
    <AbsoluteFill style={{ background: night ? `radial-gradient(120% 90% at 70% 40%, #1b1c20 0%, ${C.night} 60%)` : C.bg }}>
      <div
        style={{
          position: "absolute",
          left: (1920 - 1062) / 2,
          top: 335,
          transform: `translateY(${(1 - enter) * 70}px) scale(${drift * (1 + z * 0.3)})`,
          transformOrigin: origin,
          opacity: enter,
        }}
      >
        <Kiosk paidAt={paidAt} width={1000} adStart={adStart} />
      </div>
      <AbsoluteFill
        style={{
          background: night
            ? "linear-gradient(180deg, #08080a 0px, #08080a 270px, rgba(8,8,10,0) 330px)"
            : "linear-gradient(180deg, #eff0f2 0px, #eff0f2 270px, rgba(239,240,242,0) 330px)",
        }}
      />
      <div style={{ position: "absolute", left: 110, top: 96, width: 1300 }}>
        {eyebrow ? (
          <div style={{ marginBottom: 22 }}>
            <Eyebrow tone={night ? "white" : "ink"}>{eyebrow}</Eyebrow>
          </div>
        ) : null}
        <Caption text={caption} tone={night ? "white" : "ink"} size={58} delay={captionDelay} />
      </div>
    </AbsoluteFill>
  );
}

export function EndCard({ line, url = "cobten.com" }: { line: string; url?: string }) {
  const frame = useCurrentFrame();
  const a = useSpring(2);
  const b = ramp(frame, 14, 30, ease);
  return (
    <AbsoluteFill style={{ background: C.night, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 44 }}>
      <div style={{ transform: `scale(${0.9 + a * 0.1})`, opacity: a }}>
        <CobtenLogo size={132} tone="white" />
      </div>
      <div style={{ opacity: b, transform: `translateY(${(1 - b) * 20}px)`, textAlign: "center" }}>
        <div style={{ fontFamily, fontSize: 46, fontWeight: 500, letterSpacing: "-0.02em", color: "#fff" }}>{line}</div>
        <div
          style={{
            marginTop: 30,
            display: "inline-flex",
            padding: "14px 30px",
            borderRadius: 999,
            background: "#fff",
            color: C.ink,
            fontFamily,
            fontSize: 30,
            fontWeight: 600,
            letterSpacing: "-0.02em",
          }}
        >
          {url}
        </div>
      </div>
    </AbsoluteFill>
  );
}
