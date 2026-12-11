import { auth } from '../lib/firebase.js';

const API_URL = import.meta.env.VITE_API_URL ?? '';

async function readJson(res) {
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body;
}

export const fetchReels = (signal) =>
  fetch(`${API_URL}/api/v2/reels`, { signal }).then(readJson);

// One signature per account: 201 counts it, 409 means already signed.
export async function signReel(id) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in to endorse');
  const res = await fetch(`${API_URL}/api/v2/reels/${id}/signatures`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await user.getIdToken()}` },
  });
  if (res.status === 409) return { status: 'ALREADY' };
  return { status: 'SIGNED', reel: await readJson(res) };
}

// Read-only data for the WebMCP copilot (HW 2).
export const fetchTelemetry = (id, signal) =>
  fetch(`${API_URL}/api/v2/reels/${id}/telemetry`, { signal }).then(readJson);

export const fetchBanTimeline = (id, signal) =>
  fetch(`${API_URL}/api/v2/reels/${id}/ban-timeline`, { signal }).then(
    readJson
  );
