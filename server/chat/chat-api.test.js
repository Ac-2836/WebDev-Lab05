// @vitest-environment node
import { once } from 'node:events';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { connectMongo } from '../db-connect.js';
import { Message } from './model.js';
import { createChatRouter } from './routes.js';

// Contract: createChatRouter({ verifyToken }) exposes
//   GET  /api/rooms/:roomId/messages  200 [{ _id, roomId, senderUid,
//        senderName, role, text, createdAt }] oldest first; 404 unknown room
//   POST /api/rooms/:roomId/messages  Authorization: Bearer <Firebase ID
//        token>; 401 missing/invalid token (nothing written); 400 blank or
//        > 500 chars; 201 with the sender taken from the token only.
// verifyToken(token) resolves to the decoded token or rejects.
const verifyToken = async (token) => {
  if (token !== 'good-token') throw new Error('invalid');
  return { uid: 'u1', name: 'Khai Hung' };
};

let server;
let base;

beforeAll(async () => {
  await connectMongo(process.env.MONGODB_URI, { dbName: 'lab5_test_chat' });
  const app = createApp({
    clientOrigin: 'http://localhost:5173',
    routers: [createChatRouter({ verifyToken })],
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

beforeEach(() => Message.deleteMany({}));

const post = (body, token, room = 'appeal-hub') =>
  fetch(`${base}/api/rooms/${room}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  });

describe('chat api', () => {
  it('rejects a missing or invalid token and writes nothing', async () => {
    expect((await post({ text: 'hello' })).status).toBe(401);
    expect((await post({ text: 'hello' }, 'forged')).status).toBe(401);
    expect(await Message.countDocuments()).toBe(0);
  });

  it('rejects blank and oversized text', async () => {
    expect((await post({ text: '   ' }, 'good-token')).status).toBe(400);
    const long = 'x'.repeat(501);
    expect((await post({ text: long }, 'good-token')).status).toBe(400);
  });

  it('answers 404 for an unknown room', async () => {
    const res = await post({ text: 'hi' }, 'good-token', 'nowhere');
    expect(res.status).toBe(404);
    expect((await fetch(`${base}/api/rooms/nowhere/messages`)).status)
      .toBe(404);
  });

  it('creates a message with the sender from the token only', async () => {
    const res = await post(
      { text: ' Verify the handcam ', senderUid: 'evil', role: 'admin' },
      'good-token'
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body).toMatchObject({
      roomId: 'appeal-hub',
      senderUid: 'u1',
      senderName: 'Khai Hung',
      role: 'supporter',
      text: 'Verify the handcam',
    });
    expect(body._id).toEqual(expect.any(String));
  });

  it('lists a room oldest first', async () => {
    await post({ text: 'first' }, 'good-token');
    await post({ text: 'second' }, 'good-token');
    await post({ text: 'other room' }, 'good-token', 'hen-ho');
    const res = await fetch(`${base}/api/rooms/appeal-hub/messages`);
    expect(res.status).toBe(200);
    expect((await res.json()).map((m) => m.text)).toEqual(['first', 'second']);
  });
});
