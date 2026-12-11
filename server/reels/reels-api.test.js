// @vitest-environment node
import { once } from 'node:events';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { connectMongo } from '../db-connect.js';
import { EvidenceReel } from './model.js';
import { createReelsRouter } from './routes.js';
import { seedReels } from './seed.js';

// Contract: createReelsRouter() exposes
//   GET   /api/v2/reels              200 [{ _id, title, videoUrl, fps,
//                                         verticalRecoilDeg, endorsements }]
//   PATCH /api/v2/reels/:id/endorse  200 updated reel (endorsements + 1)
//                                    404 unknown id, 400 malformed id
// Telemetry fields every reel needs since HW 1 (H1.2).
const CASE = { player: 'himass', stage: 'grand-final', zone: 'SEA' };

let server;
let base;
let reel;

beforeAll(async () => {
  await connectMongo(process.env.MONGODB_URI, { dbName: 'lab5_test_reels' });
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
  reel = await EvidenceReel.create({
    title: 'Handcam POV',
    videoUrl: '/reels/reel-1.mp4',
    verticalRecoilDeg: 2.4,
    ...CASE,
  });
});

const endorse = (id) =>
  fetch(`${base}/api/v2/reels/${id}/endorse`, { method: 'PATCH' });

describe('reels api', () => {
  it('lists reels with numeric endorsements', async () => {
    const res = await fetch(`${base}/api/v2/reels`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toHaveLength(1);
    expect(body[0]).toMatchObject({ title: 'Handcam POV', fps: 60 });
    expect(body[0].endorsements).toBe(0);
  });

  it('keeps insertion order when createdAt values are equal', async () => {
    const createdAt = new Date('2026-01-01T00:00:00Z');
    const titles = ['A', 'B', 'C', 'D', 'E', 'F'];
    await EvidenceReel.insertMany(
      titles.map((title) => ({
        title,
        videoUrl: '/x.webm',
        verticalRecoilDeg: 1,
        ...CASE,
        createdAt,
      })),
      { timestamps: false }
    );
    const body = await (await fetch(`${base}/api/v2/reels`)).json();
    expect(body.map((r) => r.title)).toEqual(titles.concat('Handcam POV'));
  });

  it('increments endorsements by one', async () => {
    const res = await endorse(reel._id);
    expect(res.status).toBe(200);
    expect((await res.json()).endorsements).toBe(1);
  });

  it('answers 404 for an unknown id', async () => {
    const res = await endorse(new mongoose.Types.ObjectId());
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Reel not found' });
  });

  it('answers 400 for a malformed id', async () => {
    const res = await endorse('not-an-id');
    expect(res.status).toBe(400);
  });

  it('loses no update under 25 parallel endorsements', async () => {
    const results = await Promise.all(
      Array.from({ length: 25 }, () => endorse(reel._id))
    );
    expect(results.every((r) => r.status === 200)).toBe(true);
    const stored = await EvidenceReel.findById(reel._id).lean();
    expect(stored.endorsements).toBe(25);
  });

  it('rejects an unknown player, stage or zone', async () => {
    const base = { title: 'x', videoUrl: '/x.webm', verticalRecoilDeg: 1 };
    for (const bad of [
      { ...CASE, player: 'someone' },
      { ...CASE, stage: 'finals' },
      { ...CASE, zone: 'MOON' },
    ]) {
      await expect(EvidenceReel.create({ ...base, ...bad })).rejects.toThrow();
    }
  });

  it('seeds the case reels idempotently without resetting votes', async () => {
    await EvidenceReel.deleteMany({});
    await seedReels();
    const first = await EvidenceReel.findOne({
      videoUrl: '/reels/reel-1.webm',
    });
    await EvidenceReel.updateOne({ _id: first._id }, { endorsements: 7 });
    await seedReels();
    const all = await EvidenceReel.find().lean();
    expect(all).toHaveLength(4);
    expect(all.every((r) => r.player && r.stage && r.zone)).toBe(true);
    const again = all.find((r) => r.videoUrl === '/reels/reel-1.webm');
    expect(again.endorsements).toBe(7);
  });

  it('rejects a negative endorsement count at the schema', async () => {
    await expect(
      EvidenceReel.create({
        title: 'x',
        videoUrl: '/x.mp4',
        verticalRecoilDeg: 1,
        ...CASE,
        endorsements: -1,
      })
    ).rejects.toThrow();
  });
});
