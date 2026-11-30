const API_URL = import.meta.env.VITE_API_URL ?? '';

async function readJson(res) {
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body;
}

export const fetchReels = (signal) =>
  fetch(`${API_URL}/api/v2/reels`, { signal }).then(readJson);

export const endorseReel = (id) =>
  fetch(`${API_URL}/api/v2/reels/${id}/endorse`, { method: 'PATCH' }).then(
    readJson
  );
