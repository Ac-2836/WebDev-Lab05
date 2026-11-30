import { auth } from '../lib/firebase.js';

const API_URL = import.meta.env.VITE_API_URL ?? '';

async function readJson(res) {
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body;
}

export const fetchMessages = (roomId, signal) =>
  fetch(`${API_URL}/api/rooms/${roomId}/messages`, { signal }).then(readJson);

// The ID token proves who is posting; the server ignores any sender fields.
export async function postMessage(roomId, text) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in to post');
  const token = await user.getIdToken();
  const res = await fetch(`${API_URL}/api/rooms/${roomId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ text }),
  });
  return readJson(res);
}
