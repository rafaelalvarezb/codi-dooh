import { loadFont } from "@remotion/google-fonts/Geist";

export const { fontFamily } = loadFont("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin", "latin-ext"] });

/** Same palette as the cobten.com landing (app/sitio/landing.css). */
export const C = {
  bg: "#eff0f2",
  card: "#ffffff",
  ink: "#0a0a0b",
  ink2: "#3a3a40",
  muted: "#6b6b73",
  line: "#e2e3e7",
  night: "#08080a",
  night2: "#121215",
  nightMuted: "#9d9da6",
  go: "#3a8a5c",
  goBright: "#4fbf7e",
  goSoft: "#e4f3ea",
  accent: "#2b50ff",
};

export const FPS = 30;
export const W = 1920;
export const H = 1080;
