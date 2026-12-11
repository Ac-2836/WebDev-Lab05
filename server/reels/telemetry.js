// Deterministic sub-second telemetry derived from a reel: the same reel
// always yields the same samples, so tests and agents see stable data.
const SAMPLES = 40;
const STEP_MS = 100;
const TARGET_FRAME_MS = 1000 / 60;

const round = (n, places) => Number(n.toFixed(places));

function seedOf(text) {
  let h = 2166136261; // FNV-1a
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildTelemetry(reel) {
  const random = mulberry32(seedOf(String(reel._id)));
  const frameMs = 1000 / reel.fps;
  const samples = Array.from({ length: SAMPLES }, (_, i) => ({
    tMs: i * STEP_MS,
    angleDeg: round(
      reel.verticalRecoilDeg + Math.sin(i / 4) * 1.2 + (random() - 0.5) * 0.8,
      1
    ),
    desyncMs: Math.max(
      0,
      round((reel.syncOffsetMs ?? 0) + (random() - 0.5) * 6, 1)
    ),
    frameDeltaMs: round(frameMs * (1 + (random() - 0.5) * 0.01), 2),
  }));
  // A frame is stable when it is within 1% of the 60 fps frame time.
  const stable = samples.filter(
    (s) => Math.abs(s.frameDeltaMs - TARGET_FRAME_MS) <= TARGET_FRAME_MS * 0.01
  ).length;
  return {
    reelId: String(reel._id),
    fps: reel.fps,
    verticalRecoilDeg: reel.verticalRecoilDeg,
    syncOffsetMs: reel.syncOffsetMs ?? 0,
    samples,
    summary: {
      fpsStabilityPct: round((stable / SAMPLES) * 100, 1),
      recoilMaxDeg: Math.max(...samples.map((s) => s.angleDeg)),
      desyncMaxMs: Math.max(...samples.map((s) => s.desyncMs)),
    },
  };
}
