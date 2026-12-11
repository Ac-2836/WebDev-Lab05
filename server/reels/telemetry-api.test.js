// @vitest-environment node
import { once } from 'node:events';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { connectMongo } from '../db-connect.js';
import { BAN_LOG, CLIP_DURATION_MS } from './ban-log.js';
import { EvidenceReel } from './model.js';
import { createReelsRouter } from './routes.js';

// Contract (slide 31, read-only):
//   GET /api/v2/reels/:id/telemetry
//     200 { reelId, fps, verticalRecoilDeg, syncOffsetMs,
//           samples: [{ tMs, angleDeg, desyncMs, frameDeltaMs }] (40, every
//           100 ms), summary: { fpsStabilityPct, recoilMaxDeg, desyncMaxMs } }
//     same body on every request (deterministic per reel)
//   GET /api/v2/reels/:id/ban-timeline
//     200 { reelId, player, banLog: [{ at, kind, event }] oldest first,
//           handcam: { recordedAt, durationMs } | null,
//           comparison: { flaggedAt, handcamCoversFlag, offsetMs } | null }
//   both: 400 malformed id, 404 unknown reel
let server;
let base;
let covering;
let elsewhere;

const flagOf = (player) => BAN_LOG[player].find((e) => e.kind === 'flag');
const CASE = { videoUrl: '/x.webm', stage: 'grand-final', zone: 'SEA' };

beforeAll(async () => {
  await connectMongo(process.env.MONGODB_URI, { dbName: 'lab5_test_tele' });
  const app = createApp({
    clientOrigin: 'http://localhost:5173',
    routers: [createReelsRouter()],
  });
  server = app.listen(0);
  await once(server, 'listening');
  base = `http://localhost:${server.address().port}`;
});

afterAll(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

beforeEach(async () => {
  await EvidenceReel.deleteMany({});
  const flaggedAt = Date.parse(flagOf('himass').at);
  covering = await EvidenceReel.create({
    ...CASE,
    title: 'Covers the flag',
    player: 'himass',
    fps: 59.8,
    verticalRecoilDeg: 14.2,
    syncOffsetMs: 12,
    recordedAt: new Date(flaggedAt - 1500),
  });
  elsewhere = await EvidenceReel.create({
    ...CASE,
    title: 'Recorded an hour earlier',
    player: 'himass',
    fps: 53.4,
    verticalRecoilDeg: 18.9,
    recordedAt: new Date(flaggedAt - 3_600_000),
  });
});

const get = (id, what) => fetch(`${base}/api/v2/reels/${id}/${what}`);

describe('telemetry api', () => {
  it('returns 40 samples every 100 ms with a summary', async () => {
    const res = await get(covering._id, 'telemetry');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({
      reelId: covering._id.toString(),
      fps: 59.8,
      verticalRecoilDeg: 14.2,
      syncOffsetMs: 12,
    });
    expect(body.samples).toHaveLength(40);
    expect(body.samples.map((s) => s.tMs)).toEqual(
      Array.from({ length: 40 }, (_, i) => i * 100)
    );
    for (const s of body.samples) {
      expect(Math.abs(s.angleDeg - 14.2)).toBeLessThanOrEqual(3);
      expect(s.frameDeltaMs).toBeGreaterThan(0);
      expect(s.desyncMs).toBeGreaterThanOrEqual(0);
    }
    const maxAngle = Math.max(...body.samples.map((s) => s.angleDeg));
    const maxDesync = Math.max(...body.samples.map((s) => s.desyncMs));
    expect(body.summary.recoilMaxDeg).toBe(maxAngle);
    expect(body.summary.desyncMaxMs).toBe(maxDesync);
    expect(body.summary.fpsStabilityPct).toBeGreaterThanOrEqual(0);
    expect(body.summary.fpsStabilityPct).toBeLessThanOrEqual(100);
  });

  it('is deterministic per reel and differs between reels', async () => {
    const a = await (await get(covering._id, 'telemetry')).json();
    const b = await (await get(covering._id, 'telemetry')).json();
    const c = await (await get(elsewhere._id, 'telemetry')).json();
    expect(b).toEqual(a);
    expect(c.samples).not.toEqual(a.samples);
  });

  it('rates a 53.4 fps reel less stable than a 59.8 fps reel', async () => {
    const good = await (await get(covering._id, 'telemetry')).json();
    const bad = await (await get(elsewhere._id, 'telemetry')).json();
    expect(bad.summary.fpsStabilityPct).toBeLessThan(
      good.summary.fpsStabilityPct
    );
  });
});

describe('ban timeline api', () => {
  it('lists the player ban log oldest first', async () => {
    const body = await (await get(covering._id, 'ban-timeline')).json();
    expect(body.player).toBe('himass');
    const times = body.banLog.map((e) => Date.parse(e.at));
    expect(times).toEqual([...times].sort((x, y) => x - y));
    expect(body.banLog.some((e) => e.kind === 'ban')).toBe(true);
  });

  it('reports a handcam clip that covers the anti-cheat flag', async () => {
    const body = await (await get(covering._id, 'ban-timeline')).json();
    expect(body.handcam).toEqual({
      recordedAt: covering.recordedAt.toISOString(),
      durationMs: CLIP_DURATION_MS,
    });
    expect(body.comparison).toEqual({
      flaggedAt: flagOf('himass').at,
      handcamCoversFlag: true,
      offsetMs: 1500,
    });
  });

  it('reports a clip that does not cover the flag', async () => {
    const body = await (await get(elsewhere._id, 'ban-timeline')).json();
    expect(body.comparison.handcamCoversFlag).toBe(false);
    expect(body.comparison.offsetMs).toBe(3_600_000);
  });

  it('answers 400 for a malformed id and 404 for an unknown reel', async () => {
    for (const what of ['telemetry', 'ban-timeline']) {
      expect((await get('nope', what)).status).toBe(400);
      const unknown = new mongoose.Types.ObjectId();
      expect((await get(unknown, what)).status).toBe(404);
    }
  });
});
