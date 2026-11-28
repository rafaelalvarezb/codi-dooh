/**
 * "Café Aurora": a made-up sample ad (30 s) used in the explainer videos, so
 * no real brand appears as if it were a cobten client.
 */
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { ramp, useSpring } from "./components";
import { fontFamily } from "./theme";

const CREAM = "#f6ead9";
const ROAST = "#3b2416";
const ORANGE = "#e0703a";
const SAGE = "#7d9a78";

function Cup({ size, color = ROAST, steam = CREAM }: { size: number; color?: string; steam?: string }) {
  const frame = useCurrentFrame();
  const wave = (i: number) => Math.sin((frame + i * 12) / 9) * 6;
  return (
    <svg viewBox="0 0 200 220" style={{ width: size, height: size * 1.1 }}>
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${70 + i * 30} 70 q ${wave(i)} -18 0 -34 q ${-wave(i)} -16 0 -32`}
          stroke={steam}
          strokeWidth="7"
          strokeLinecap="round"
          fill="none"
          opacity={0.55 + 0.35 * Math.sin((frame + i * 20) / 14)}
        />
      ))}
      <path d="M30 90 h130 v50 a65 65 0 0 1 -130 0 z" fill={color} />
      <path d="M160 102 h12 a22 22 0 0 1 0 44 h-14" stroke={color} strokeWidth="12" fill="none" />
      <ellipse cx="95" cy="212" rx="85" ry="8" fill={color} opacity="0.25" />
    </svg>
  );
}

function Word({ children, size, color, delay = 0, weight = 700 }: { children: string; size: number; color: string; delay?: number; weight?: number }) {
  const s = useSpring(delay, 18);
  return (
    <div
      style={{
        fontFamily,
        fontWeight: weight,
        fontSize: size,
        letterSpacing: "-0.045em",
        lineHeight: 0.95,
        color,
        transform: `translateY(${(1 - s) * 40}px)`,
        opacity: Math.min(1, s * 1.4),
      }}
    >
      {children}
    </div>
  );
}

function Panel({ bg, children }: { bg: string; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const o = ramp(frame, 0, 8);
  return <AbsoluteFill style={{ background: bg, opacity: o, alignItems: "center", justifyContent: "center" }}>{children}</AbsoluteFill>;
}

export function AnuncioCafe() {
  const { fps } = useVideoConfig();
  const S = 6 * fps;
  return (
    <AbsoluteFill style={{ background: ROAST }}>
      <Sequence durationInFrames={S}>
        <Panel bg={ROAST}>
          <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
            <Cup size={330} color={ORANGE} />
            <div>
              <Word size={70} color={ORANGE} weight={600}>
                desde 1998
              </Word>
              <Word size={190} color={CREAM} delay={6}>
                Café
              </Word>
              <Word size={190} color={CREAM} delay={10}>
                Aurora
              </Word>
            </div>
          </div>
        </Panel>
      </Sequence>
      <Sequence from={S} durationInFrames={S}>
        <Panel bg={ORANGE}>
          <div style={{ textAlign: "center" }}>
            <Word size={420} color={ROAST}>
              2×1
            </Word>
            <Word size={110} color={CREAM} delay={8}>
              en lattes
            </Word>
          </div>
        </Panel>
      </Sequence>
      <Sequence from={S * 2} durationInFrames={S}>
        <Panel bg={CREAM}>
          <Clock />
        </Panel>
      </Sequence>
      <Sequence from={S * 3} durationInFrames={S}>
        <Panel bg={SAGE}>
          <div style={{ textAlign: "center" }}>
            <Word size={90} color={CREAM} weight={600}>
              Plaza Centro
            </Word>
            <Word size={230} color={ROAST} delay={6}>
              Nivel 1
            </Word>
            <Word size={70} color={CREAM} delay={12} weight={500}>
              junto a los elevadores
            </Word>
          </div>
        </Panel>
      </Sequence>
      <Sequence from={S * 4} durationInFrames={S}>
        <Panel bg={ROAST}>
          <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
            <Cup size={220} color={CREAM} steam={ORANGE} />
            <Word size={150} color={CREAM}>
              Te esperamos
            </Word>
            <Word size={64} color={ORANGE} delay={8} weight={600}>
              Café Aurora · Plaza Centro
            </Word>
          </div>
        </Panel>
      </Sequence>
    </AbsoluteFill>
  );
}

function Clock() {
  const frame = useCurrentFrame();
  const turn = interpolate(frame, [0, 150], [0, 270]);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
      <svg viewBox="0 0 200 200" style={{ width: 380, height: 380 }}>
        <circle cx="100" cy="100" r="88" fill="none" stroke={ROAST} strokeWidth="12" />
        <line x1="100" y1="100" x2="100" y2="48" stroke={ORANGE} strokeWidth="12" strokeLinecap="round" transform={`rotate(${120 + turn / 12} 100 100)`} />
        <line x1="100" y1="100" x2="100" y2="30" stroke={ROAST} strokeWidth="8" strokeLinecap="round" transform={`rotate(${turn} 100 100)`} />
        <circle cx="100" cy="100" r="9" fill={ROAST} />
      </svg>
      <div>
        <Word size={100} color={ORANGE} weight={600}>
          todas las tardes
        </Word>
        <Word size={210} color={ROAST} delay={6}>
          4 a 7 pm
        </Word>
      </div>
    </div>
  );
}
