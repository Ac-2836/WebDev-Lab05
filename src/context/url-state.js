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

// Reels filters (HW 1). Unknown values mean "all".
export const PLAYERS = ['himass', 'tanvuu'];
export const STAGES = ['group-stage', 'semi-final', 'grand-final'];

export function readReelFilters(search) {
  const params = new URLSearchParams(search);
  const player = params.get('player');
  const stage = params.get('stage');
  return {
    player: PLAYERS.includes(player) ? player : '',
    stage: STAGES.includes(stage) ? stage : '',
  };
}

export function withReelFilters(search, { player, stage }) {
  const params = new URLSearchParams(search);
  for (const [key, value] of Object.entries({ player, stage })) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  return `?${params}`;
}
