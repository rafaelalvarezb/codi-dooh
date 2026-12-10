import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildSequence, interleaveWithHouse } from "@/lib/rotation";
import {
  checkCreative,
  checkSource,
  clampTrimStart,
  needsTrim,
  letterboxFor,
  isH264,
  matchDuration,
} from "@/lib/video/rules";
import { probeMp4 } from "@/lib/video/probe";
import { kioskPath, screenToken, verifyScreenToken } from "@/lib/screen-token";
import { billedCents, campaignDays, campaignMarketValueCents } from "@/lib/pricing";

describe("rotation (smooth weighted round-robin)", () => {
  const count = (seq: string[]) =>
    seq.reduce<Record<string, number>>((acc, id) => ({ ...acc, [id]: (acc[id] ?? 0) + 1 }), {});

  it("gives each creative its share of voice", () => {
    const seq = buildSequence([
      { id: "a", weight: 3 },
      { id: "b", weight: 1 },
    ]);
    expect(seq).toHaveLength(4);
    expect(count(seq)).toEqual({ a: 3, b: 1 });
  });

  it("interleaves instead of playing in blocks", () => {
    expect(buildSequence([{ id: "a", weight: 2 }, { id: "b", weight: 1 }])).toEqual(["a", "b", "a"]);
    const seq = buildSequence([{ id: "a", weight: 2 }, { id: "b", weight: 2 }]);
    expect(seq).toEqual(["a", "b"]);
  });

  it("reduces by common divisor, ignores invalid weights and is deterministic", () => {
    expect(buildSequence([{ id: "x", weight: 4 }, { id: "y", weight: 2 }])).toHaveLength(3);
    expect(buildSequence([{ id: "x", weight: 0 }, { id: "y", weight: -1 }])).toEqual([]);
    expect(buildSequence([])).toEqual([]);
    const items = [{ id: "b", weight: 1 }, { id: "a", weight: 1 }, { id: "c", weight: 2 }];
    expect(buildSequence(items)).toEqual(buildSequence([...items].reverse()));
  });

  it("caps very long cycles while keeping every creative", () => {
    const seq = buildSequence([{ id: "big", weight: 1000 }, { id: "small", weight: 1 }]);
    expect(seq.length).toBeLessThanOrEqual(121);
    expect(seq).toContain("small");
  });
});

const u32 = (n: number) => {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
};

describe("interleaveWithHouse (bundled ads + live campaigns)", () => {
  const ad = (src: string) => ({ src });
  const house = Array.from({ length: 9 }, (_, n) => ad(`/ads/h${n}.mp4`));
  const srcs = (items: { src: string }[]) => items.map((i) => i.src);

  it("plays only house ads when nothing is live", () => {
    expect(interleaveWithHouse([], house)).toEqual(house);
  });

  it("slots one live ad after every 3 house ads", () => {
    const out = srcs(interleaveWithHouse([ad("/live.mp4")], house));
    expect(out).toHaveLength(12);
    expect(out.filter((s) => s === "/live.mp4")).toHaveLength(3);
    out.forEach((s, n) => expect(s === "/live.mp4").toBe(n % 4 === 3));
    expect(new Set(out.filter((s) => s !== "/live.mp4")).size).toBe(9);
  });

  it("includes every live ad even when there are more than slots", () => {
    const live = Array.from({ length: 5 }, (_, n) => ad(`/live${n}.mp4`));
    const out = srcs(interleaveWithHouse(live, house));
    for (const l of live) expect(out).toContain(l.src);
  });

  it("drops a house ad that uses the same file as a live one", () => {
    const out = srcs(interleaveWithHouse([ad("/ads/h4.mp4")], house));
    expect(out.filter((s) => s === "/ads/h4.mp4")).toHaveLength(3);
    out.forEach((s, n) => expect(s === "/ads/h4.mp4").toBe(n % 4 === 3));
  });

  it("plays only live ads when there are no house ads", () => {
    const live = [ad("/a.mp4"), ad("/b.mp4")];
    expect(interleaveWithHouse(live, [])).toEqual(live);
  });
});

describe("creative rules", () => {
  const ok = { codec: "avc1.64001f", durationMs: 6000, width: 1920, height: 1080, sizeBytes: 5e6 };

  it("spots run 5–15 s (±0.5 s)", () => {
    expect(checkCreative(ok).ok).toBe(true);
    expect(matchDuration(6_040)).toBe(6);
    expect(matchDuration(15_040)).toBe(15);
    expect(matchDuration(4_400)).toBeNull();
    expect(matchDuration(16_000)).toBeNull();
    expect(checkCreative({ ...ok, durationMs: 15_000, sizeBytes: 37e6, width: 1080, height: 1920 }).ok).toBe(true);
  });

  it("accepts longer originals and images; the 15 s cut stays inside the video", () => {
    expect(checkSource({ durationMs: 30_040, width: 1920, height: 1080, sizeBytes: 58e6 })).toEqual([]);
    expect(checkSource({ durationMs: 0, width: 1080, height: 1350, sizeBytes: 2e6, image: true })).toEqual([]);
    expect(checkSource({ durationMs: 3_000, width: 1920, height: 1080, sizeBytes: 1e6 })[0]).toMatch(/al menos 5/);
    expect(checkSource({ durationMs: 11 * 60_000, width: 1920, height: 1080, sizeBytes: 1e6 })[0]).toMatch(/máximo 10 minutos/);
    expect(needsTrim(15_400)).toBe(false);
    expect(needsTrim(15_600)).toBe(true);
    expect(clampTrimStart(undefined, 30_000)).toBe(0);
    expect(clampTrimStart(12_000, 30_000)).toBe(12_000);
    expect(clampTrimStart(25_000, 30_000)).toBe(15_000);
    expect(clampTrimStart(-5, 30_000)).toBe(0);
  });

  it("rejects other codecs, heavy files, wrong durations and low resolution", () => {
    expect(isH264("hvc1.1.6.L93")).toBe(false);
    expect(isH264("avc3.640028")).toBe(true);
    const bad = checkCreative({ codec: "hvc1", durationMs: 45_000, width: 640, height: 360, sizeBytes: 300 * 1024 * 1024 });
    expect(bad.ok).toBe(false);
    expect(bad.errors).toHaveLength(4);
  });

  it("reads MP4s whose metadata mp4box rejects (Premiere ©TIM inside udta)", () => {
    // Same structure as a Premiere export: moov › udta › ©TIM (timecode atom).
    const src = readFileSync(path.join(process.cwd(), "public/ads/spot-01.mp4"));
    const moovAt = src.indexOf(Buffer.from("moov")) - 4;
    const moovSize = src.readUInt32BE(moovAt);
    const tim = Buffer.concat([u32(16), Buffer.from([0xa9, 0x54, 0x49, 0x4d]), Buffer.from("00:00:00")]);
    const udta = Buffer.concat([u32(8 + tim.length), Buffer.from("udta"), tim]);
    const moov = Buffer.concat([u32(moovSize + udta.length), src.subarray(moovAt + 4, moovAt + moovSize), udta]);
    const buf = Buffer.concat([src.subarray(0, moovAt), moov, src.subarray(moovAt + moovSize)]);
    const meta = probeMp4(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
    expect(meta?.codec).toMatch(/^avc1\./);
    expect(meta?.width).toBeGreaterThan(0);
    expect(meta?.durationMs).toBeGreaterThan(0);
  });

  it("never crops: tells where the black bars go in the 828×768 column", () => {
    expect(letterboxFor(1920, 1080)).toBe("topBottom"); // 16:9 is wider than the column
    expect(letterboxFor(1080, 1920)).toBe("sides"); // 9:16 is taller
    expect(letterboxFor(828, 768)).toBe("none");
    expect(letterboxFor(1080, 1000)).toBe("none"); // within 4%
    expect(checkCreative({ ...ok, width: 1080, height: 1920 }).letterbox).toBe("sides");
  });

  it("probes a real (fragmented) MP4 from the repo", () => {
    const buf = readFileSync(path.join(process.cwd(), "public/ads/spot-01.mp4"));
    const meta = probeMp4(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
    // public/ads bumpers are fragmented MP4s: the movie header says 0 s, the
    // duration comes from the video samples.
    expect(meta).toEqual({ codec: "avc1.640028", durationMs: 6000, width: 1920, height: 1080 });
    expect(probeMp4(new ArrayBuffer(16))).toBeNull();
  });
});

describe("screen token", () => {
  const key = Buffer.from("s".repeat(32));
  it("verifies only the current version", () => {
    const t = screenToken("scr_1", 1, key);
    expect(verifyScreenToken("scr_1", 1, t, key)).toBe(true);
    expect(verifyScreenToken("scr_1", 2, t, key)).toBe(false);
    expect(verifyScreenToken("scr_2", 1, t, key)).toBe(false);
    expect(verifyScreenToken("scr_1", null, t, key)).toBe(false);
    expect(verifyScreenToken("scr_1", 1, `${t}x`, key)).toBe(false);
    expect(verifyScreenToken("scr_1", 1, undefined, key)).toBe(false);
  });
  it("builds the kiosk link", () => {
    expect(kioskPath({ id: "scr_1", profile: "parking" }, "tok")).toBe(
      "/?profile=parking&screen=scr_1&token=tok&session=1",
    );
  });
});

describe("pricing", () => {
  const start = new Date("2026-12-01T00:00:00Z");
  it("prorates spots × price by day over a 30-day month", () => {
    const end = new Date("2026-12-31T00:00:00Z");
    expect(campaignDays(start, end)).toBe(30);
    expect(
      campaignMarketValueCents({ spotPriceCents: 100_000, screens: [{ spots: 1 }, { spots: 2 }], startsAt: start, endsAt: end }),
    ).toBe(300_000);
    const week = new Date("2026-12-08T00:00:00Z");
    expect(
      campaignMarketValueCents({ spotPriceCents: 100_000, screens: [{ spots: 1 }], startsAt: start, endsAt: week }),
    ).toBe(23_333);
  });
  it("bills only paid campaigns", () => {
    expect(billedCents("paid", 500)).toBe(500);
    expect(billedCents("pilot", 500)).toBe(0);
    expect(billedCents("house", 500)).toBe(0);
  });
});
