"use client";

import { ExperienceVideo } from "./ExperienceVideo";

/** Seconds on a 60 s strip: when the ad played and when payments happened. */
const PLAYS = [
  [2, 14],
  [24, 36],
  [46, 58],
];
const PAYMENTS = [9, 19, 31, 41, 50];
const during = (t: number) => PLAYS.some(([a, b]) => t >= a && t <= b);

/**
 * "Ver experiencia para anunciantes": the explainer video (when
 * public/landing/experiencia-anunciantes.mp4 exists) plus the
 * "pagos durante tu anuncio" idea, explained in words.
 */
export function AdvertiserExperience({ videoSrc, posterSrc }: { videoSrc: string | null; posterSrc: string | null }) {
  return (
    <ExperienceVideo
      label="Ver experiencia para anunciantes"
      title="La experiencia para anunciantes"
      videoSrc={videoSrc}
      posterSrc={posterSrc}
      placeholder={
        <div className="grid aspect-video w-full place-items-center rounded-[18px] bg-[var(--cb-night)] text-center text-white">
          <div className="px-6">
            <p className="text-[20px] font-semibold tracking-[-0.02em]">Muy pronto: el video de la experiencia</p>
            <p className="mt-2 text-[15px] text-white/60">Mientras tanto, así funciona la métrica que solo cobten te da.</p>
          </div>
        </div>
      }
    >
      <div className="px-6 pt-6 pb-7 sm:px-8 sm:pb-8">
        <p className="text-[17px] font-semibold tracking-[-0.02em]">Pagos durante tu anuncio</p>
        <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-[var(--cb-muted)]">
          Ejemplo de un minuto en una pantalla. Tu anuncio pasó 3 veces (barras negras). En ese minuto, 5 personas pagaron
          su boleto con CoDi (puntos). <strong className="font-medium text-[var(--cb-ink)]">3 pagaron mientras tu anuncio estaba en pantalla</strong>{" "}
          (verdes): estaban frente a ella, con el celular en la mano, viendo tu marca. Ese número te lo damos en tu campaña.
        </p>
        <div className="relative mt-6 h-14" role="img" aria-label="Un minuto: tu anuncio pasó 3 veces y 3 de los 5 pagos ocurrieron mientras pasaba">
          <div className="absolute inset-x-0 top-[22px] h-3 rounded-full bg-[var(--cb-bg)]" />
          {PLAYS.map(([a, b]) => (
            <div
              key={a}
              className="absolute top-[22px] h-3 rounded-full bg-[var(--cb-ink)]"
              style={{ left: `${(a / 60) * 100}%`, width: `${((b - a) / 60) * 100}%` }}
            />
          ))}
          {PAYMENTS.map((t) => (
            <span
              key={t}
              className={`absolute top-[17px] size-[22px] -translate-x-1/2 rounded-full border-[3px] border-white ${during(t) ? "bg-[#0f8f45]" : "bg-[#c4c4ca]"}`}
              style={{ left: `${(t / 60) * 100}%` }}
            />
          ))}
        </div>
        <div className="mt-1 flex justify-between font-mono text-[11px] text-[var(--cb-muted)]">
          <span>0 s</span>
          <span>60 s</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[var(--cb-muted)]">
          <span className="flex items-center gap-2">
            <span className="h-2 w-5 rounded-full bg-[var(--cb-ink)]" />
            Tu anuncio en pantalla
          </span>
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-[#0f8f45]" />
            Pagó mientras pasaba tu anuncio
          </span>
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-[#c4c4ca]" />
            Pagó en otro momento
          </span>
        </div>
      </div>
    </ExperienceVideo>
  );
}
