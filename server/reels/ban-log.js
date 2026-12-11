// Fictional training case: server ban log for the 2026-09-23 ban wave.
// Not real records.
export const CLIP_DURATION_MS = 4000;

export const BAN_LOG = {
  himass: [
    {
      at: '2026-09-21T12:40:05.000Z',
      kind: 'flag',
      event: 'Anti-cheat flag: recoil pattern anomaly (match 2, Erangel)',
    },
    {
      at: '2026-09-22T09:15:00.000Z',
      kind: 'review',
      event: 'Automated review queued',
    },
    {
      at: '2026-09-23T03:00:00.000Z',
      kind: 'ban',
      event: 'Account banned in the 2026-09-23 wave',
    },
  ],
  tanvuu: [
    {
      at: '2026-09-21T13:10:42.000Z',
      kind: 'flag',
      event: 'Anti-cheat flag: input timing anomaly (match 4, Miramar)',
    },
    {
      at: '2026-09-23T03:00:00.000Z',
      kind: 'ban',
      event: 'Account banned in the 2026-09-23 wave',
    },
  ],
};

// Does the handcam clip cover the moment the anti-cheat flagged the player?
export function compareBanTimeline(banLog, recordedAt) {
  const flag = banLog.find((e) => e.kind === 'flag');
  if (!flag || !recordedAt) return null;
  const offsetMs = Date.parse(flag.at) - recordedAt.getTime();
  return {
    flaggedAt: flag.at,
    handcamCoversFlag: offsetMs >= 0 && offsetMs <= CLIP_DURATION_MS,
    offsetMs,
  };
}
