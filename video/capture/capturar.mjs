/**
 * Captures the real platform for the explainer videos.
 *
 *   node capture/capturar.mjs [baseUrl] [videoLargo.mp4]
 *
 * Needs `npm run dev` in the repo root (local data, demo seeded). Writes PNGs
 * at 2x plus capturas.json (element boxes used to zoom/point in the video).
 * Only cosmetic DOM tweaks for the shots (hide dev badge, demo chips, sandbox
 * banner; sample brand name). Nothing is changed in the app.
 */
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "public", "capturas");
const B = process.argv[2] || "http://localhost:3000";
const LONG_VIDEO = process.argv[3];
const BRAND = "Café Aurora";
/** Sections to capture: a (anunciante), h (host), k (kiosco). */
const ONLY = process.env.SOLO || "ahk";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const boxes = {};

async function tidy(page) {
  await page.addStyleTag({ content: "nextjs-portal{display:none!important} *{caret-color:transparent!important}" });
  await page.evaluate((brand) => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.nodeValue.includes("Marca de prueba")) n.nodeValue = n.nodeValue.replaceAll("Marca de prueba", brand);
      if (n.nodeValue.includes("Campaña de ejemplo")) n.nodeValue = n.nodeValue.replaceAll("Campaña de ejemplo", "Temporada de invierno");
      // The demo kiosk charges $0.01; show a realistic ticket in the videos.
      if (/\b0\.01\b/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/\b0\.01\b/g, "35.00");
    }
    for (const el of document.querySelectorAll("span,div,p")) {
      const t = el.textContent.trim();
      if ((t === "DEMO" || t === "Demo") && el.children.length === 0) el.style.display = "none";
    }
    // Sandbox banner (first block above the header).
    for (const el of document.querySelectorAll("body div")) {
      if (el.textContent.startsWith("Estás en una cuenta de prueba") && el.textContent.length < 200) {
        el.closest("div.bg-\\[var\\(--cd-accent\\)\\], div[class*='bg-']")?.remove();
        break;
      }
    }
  }, BRAND);
}

async function box(page, name, locator) {
  const b = await locator.first().boundingBox();
  if (b) boxes[name] = { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
}

async function shot(page, name, opts = {}) {
  await page.waitForTimeout(opts.wait ?? 700);
  await tidy(page);
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: !!opts.full });
  console.log("✓", name);
}

// ─── Anunciante (cuenta de prueba) ─────────────────────────────────────────
if (ONLY.includes("a")) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(`${B}/probar`, { waitUntil: "load" });
  await page.waitForURL(/\/anunciantes\/campanas\/cmp_/, { timeout: 90_000 });
  await page.waitForTimeout(2500);
  const results = page.getByText("Pagos durante tu anuncio").first();
  await results.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -140));
  await box(page, "resultados", page.locator("section, div").filter({ has: page.getByText("Pagos durante tu anuncio") }).last());
  await shot(page, "a-resultados", { wait: 1200 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await box(page, "preview", page.locator("video").first());
  await shot(page, "a-campana");

  await page.goto(`${B}/anunciantes/campanas/nueva`, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  await page.getByLabel("Nombre de la campaña").fill("Temporada de invierno");
  await shot(page, "a-1-nombre");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForTimeout(800);
  await shot(page, "a-2-video");

  if (LONG_VIDEO) {
    await page.locator('input[type="file"]').setInputFiles(LONG_VIDEO);
    await page.getByText("Elige qué 15 segundos se muestran").waitFor({ timeout: 60_000 });
    await page.waitForTimeout(3000);
    const track = page.locator("div.cursor-grab");
    await box(page, "tramo", track);
    await shot(page, "a-3-tramo");
    const tb = await track.boundingBox();
    await page.mouse.move(tb.x + tb.width * 0.25, tb.y + tb.height / 2);
    await page.mouse.down();
    await page.mouse.move(tb.x + tb.width * 0.55, tb.y + tb.height / 2, { steps: 8 });
    await page.mouse.up();
    await box(page, "tramo2", track);
    await shot(page, "a-4-tramo-movido", { wait: 1200 });
    await page.getByRole("button", { name: "Usar este tramo" }).click();
    await page.getByText(/Tu video se ve completo/).waitFor({ timeout: 240_000 });
    await shot(page, "a-5-listo", { wait: 2500 });
  } else {
    const lib = page.getByRole("button", { name: /Campaña de ejemplo|Video de ejemplo|spot/i }).first();
    if (await lib.count()) await lib.click();
    await shot(page, "a-5-listo", { wait: 1500 });
  }
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForTimeout(1200);
  const rows = page.locator('input[type="checkbox"]');
  await rows.nth(0).check();
  await rows.nth(1).check();
  await page.waitForTimeout(400);
  const more = page.getByRole("group", { name: /Frecuencia en/ }).first().getByRole("button").last();
  await more.click();
  await page.waitForTimeout(600);
  await box(page, "pantallas", page.locator("ul, div").filter({ has: page.getByText(/Sale ≈ cada/) }).last());
  await box(page, "resumen", page.locator("aside").first());
  await shot(page, "a-6-pantallas", { wait: 900 });
  await page.getByRole("button", { name: "Continuar" }).click();
  await shot(page, "a-7-fechas", { wait: 1000 });
  await page.getByRole("button", { name: "Continuar" }).click();
  await shot(page, "a-8-revision", { wait: 1000 });
  await box(page, "publicar", page.getByRole("button", { name: "Publicar" }));
  await page.getByRole("button", { name: "Publicar" }).click();
  await page.waitForURL(/\/anunciantes\/campanas\/cmp_/, { timeout: 60_000 });
  await shot(page, "a-9-publicada", { wait: 2500 });
  await ctx.close();
}

// ─── Host (admin "operar como" el estacionamiento demo) ────────────────────
let kioskPath = null;
if (ONLY.includes("h") || ONLY.includes("k")) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const login = await ctx.request.post(`${B}/api/auth/login`, { data: { email: "admin@codidooh.mx", password: "codidooh" } });
  if (!login.ok()) throw new Error(`admin login ${login.status()}`);
  await page.goto(`${B}/admin`, { waitUntil: "load" });
  await page.waitForTimeout(2000);
  kioskPath = await page.locator('a[href*="scr_demo_salida_a"]').first().getAttribute("href");
  const sw = await ctx.request.post(`${B}/api/auth/switch-org`, { data: { orgId: "org_demohost01" } });
  if (!sw.ok()) throw new Error(`switch-org ${sw.status()} ${await sw.text()}`);
  for (const [path, name] of [
    ["/host", "h-1-resumen"],
    ["/host/ingresos", "h-2-ingresos"],
    ["/host/pantallas", "h-3-pantallas"],
    ["/host/campanas", "h-4-anuncios"],
  ]) {
    await page.goto(`${B}${path}`, { waitUntil: "load" });
    await page.waitForTimeout(2000);
    await page.evaluate(() => {
      for (const el of document.querySelectorAll("body div")) {
        if (el.textContent.trim().startsWith("Operas como") && el.textContent.length < 120) {
          el.closest("div.bg-\\[var\\(--cd-night\\)\\]")?.remove();
          break;
        }
      }
      for (const a of document.querySelectorAll('header a[href="/admin"]')) a.remove();
    });
    await shot(page, name);
  }
  await ctx.close();
}

// ─── Kiosco: anuncio + QR, luego "Pago recibido" ───────────────────────────
if (ONLY.includes("k")) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  let paid = false;
  await page.route("**/api/codi/status**", (route) =>
    route.fulfill({
      contentType: "application/json",
      body: JSON.stringify(paid ? { paid: true, transactionId: "CODI-7F3K21", amount: 35 } : { paid: false }),
    }),
  );
  const url = new URL(kioskPath, B);
  url.searchParams.set("session", "1");
  url.searchParams.set("frame", "0");
  await page.goto(url.toString(), { waitUntil: "load" });
  await page.waitForTimeout(6000);
  await box(page, "kiosco-anuncio", page.locator("video").first());
  await box(page, "kiosco-qr", page.locator("img[alt*='QR' i], canvas").first());
  await shot(page, "k-1-qr", { wait: 500 });
  paid = true;
  await page.getByText("Pago recibido").first().waitFor({ timeout: 15_000 });
  await shot(page, "k-2-pagado", { wait: 1200 });
  await ctx.close();
}

const boxFile = join(OUT, "capturas.json");
let prev = {};
try { prev = JSON.parse(readFileSync(boxFile, "utf8")); } catch {}
writeFileSync(boxFile, JSON.stringify({ ...prev, ...boxes }, null, 2));
console.log(boxes);
await browser.close();
