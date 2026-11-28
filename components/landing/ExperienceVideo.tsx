"use client";

import { useRef, type ReactNode } from "react";
import { IconClose } from "./icons";

/**
 * A button that opens an explainer video in a dialog. The click starts it
 * with sound (it's a user gesture); closing pauses it. Without `videoSrc` it
 * shows `placeholder` instead.
 */
export function ExperienceVideo({
  label,
  title,
  videoSrc,
  posterSrc,
  variant = "solid",
  placeholder,
  children,
}: {
  label: string;
  title: string;
  videoSrc: string | null;
  posterSrc: string | null;
  variant?: "solid" | "outline" | "night";
  placeholder?: ReactNode;
  children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const open = () => {
    dialog.current?.showModal();
    if (video.current) {
      video.current.currentTime = 0;
      void video.current.play().catch(() => {});
    }
  };
  const close = () => {
    video.current?.pause();
    dialog.current?.close();
  };

  const look = {
    solid: "bg-[var(--cb-ink)] text-white hover:opacity-90",
    outline: "border border-[var(--cb-line)] bg-white hover:border-[var(--cb-ink)]",
    night: "border border-white/15 text-white hover:bg-white/10",
  }[variant];

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={`inline-flex h-12 items-center gap-2 rounded-full px-6 text-[15px] font-medium transition ${look}`}
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
          <path d="M8 5.5v13l10.5-6.5z" />
        </svg>
        {label}
      </button>

      <dialog
        ref={dialog}
        onClick={(e) => e.target === dialog.current && close()}
        onClose={() => video.current?.pause()}
        aria-label={title}
        className="m-auto w-[min(1040px,calc(100vw-32px))] max-w-none rounded-[28px] bg-white p-0 text-[var(--cb-ink)] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.6)] backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center justify-between px-6 pt-5 sm:px-8">
          <p className="text-[18px] font-semibold tracking-[-0.02em]">{title}</p>
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar"
            className="grid size-10 place-items-center rounded-full hover:bg-[var(--cb-bg)]"
          >
            <IconClose className="size-5" />
          </button>
        </div>

        <div className={`px-6 pt-4 sm:px-8 ${children ? "" : "pb-7 sm:pb-8"}`}>
          {videoSrc ? (
            <video
              ref={video}
              src={videoSrc}
              poster={posterSrc ?? undefined}
              controls
              playsInline
              preload="metadata"
              className="aspect-video w-full rounded-[18px] bg-black"
            />
          ) : (
            placeholder
          )}
        </div>
        {children}
      </dialog>
    </>
  );
}
