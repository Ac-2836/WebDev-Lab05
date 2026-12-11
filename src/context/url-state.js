// The URL mirrors the active tab so every homework has its own link.
export const TAB_IDS = ['evidence', 'reels', 'chat'];

export function readTab(search) {
  const tab = new URLSearchParams(search).get('tab');
  return TAB_IDS.includes(tab) ? tab : 'evidence';
}

// Keeps every other query parameter (for example the reels filters).
export function withTab(search, tab) {
  const params = new URLSearchParams(search);
  params.set('tab', tab);
  return `?${params}`;
}
