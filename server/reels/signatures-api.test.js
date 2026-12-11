// @vitest-environment node
import { once } from 'node:events';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { connectMongo } from '../db-connect.js';
import { EvidenceReel } from './model.js';
import { createReelsRouter } from './routes.js';
import { AppealSignature } from './signature-model.js';

// Contract (slide 30): POST /api/v2/reels/:id/signatures
//   Authorization: Bearer <Firebase ID token>, else 401 (nothing written)
//   400 malformed id; 404 unknown reel (no signature stored)
//   201 + reel with endorsements + 1 on the first signature of a voter
//   409 and no increment when the same voter signs again (E11000)
//   voterHash = sha256(req.ip + uid), unique per { reelId, voterHash }
// createReelsRouter({ verifyToken }) takes the same verifier as the chat API.
const verifyToken = async (token) => {
  const match = /^good-(\w+)$/.exec(token);
  if (!match) throw new Error('invalid');
  return { uid: match[1] };
};

let server;
let base;
let reel;

beforeAll(async () => {
  await connectMongo(process.env.MONGODB_URI, { dbName: 'lab5_test_sign' });
  const app = createApp({
    clientOrigin: 'http://localhost:5173',
    routers: [createReelsRouter({ verifyToken })],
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
  await AppealSignature.deleteMany({});
  await AppealSignature.syncIndexes();
  reel = await EvidenceReel.create({
    title: 'Handcam POV',
    videoUrl: '/reels/reel-1.webm',
    player: 'himass',
    stage: 'grand-final',
    zone: 'SEA',
    verticalRecoilDeg: 14.2,
  });
});

const sign = (id, token) =>
  fetch(`${base}/api/v2/reels/${id}/signatures`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

const endorsements = async () =>
  (await EvidenceReel.findById(reel._id).lean()).endorsements;

describe('appeal signatures api', () => {
  it('rejects a missing or forged token and writes nothing', async () => {
    expect((await sign(reel._id)).status).toBe(401);
    expect((await sign(reel._id, 'forged')).status).toBe(401);
    expect(await AppealSignature.countDocuments()).toBe(0);
    expect(await endorsements()).toBe(0);
  });

  it('answers 400 for a malformed id', async () => {
    expect((await sign('not-an-id', 'good-u1')).status).toBe(400);
  });

  it('answers 404 for an unknown reel and stores no signature', async () => {
    const res = await sign(new mongoose.Types.ObjectId(), 'good-u1');
    expect(res.status).toBe(404);
    expect(await AppealSignature.countDocuments()).toBe(0);
  });

  it('counts the first signature of a voter', async () => {
    const res = await sign(reel._id, 'good-u1');
    expect(res.status).toBe(201);
    expect((await res.json()).endorsements).toBe(1);
    const [stored] = await AppealSignature.find().lean();
    expect(stored.reelId.toString()).toBe(reel._id.toString());
    expect(stored.voterHash).toMatch(/^[0-9a-f]{64}$/);
    expect(stored.voterHash).not.toContain('u1');
  });

  it('answers 409 and does not count a repeat signature', async () => {
    await sign(reel._id, 'good-u1');
    const res = await sign(reel._id, 'good-u1');
    expect(res.status).toBe(409);
    expect(await endorsements()).toBe(1);
  });

  it('counts different voters separately', async () => {
    await sign(reel._id, 'good-u1');
    expect((await sign(reel._id, 'good-u2')).status).toBe(201);
    expect(await endorsements()).toBe(2);
  });

  it('gives exactly one signature for 20 parallel requests', async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, () => sign(reel._id, 'good-u1'))
    );
    const statuses = results.map((r) => r.status).sort();
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(19);
    expect(await AppealSignature.countDocuments()).toBe(1);
    expect(await endorsements()).toBe(1);
  });

  it('no longer offers the non-idempotent PATCH endorse route', async () => {
    const res = await fetch(`${base}/api/v2/reels/${reel._id}/endorse`, {
      method: 'PATCH',
    });
    expect(res.status).toBe(404);
    expect(await endorsements()).toBe(0);
  });
});
