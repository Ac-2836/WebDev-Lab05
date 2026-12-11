import { BAN_LOG } from './ban-log.js';
import { EvidenceReel } from './model.js';

const flagMs = (player) =>
  Date.parse(BAN_LOG[player].find((e) => e.kind === 'flag').at);
const before = (player, ms) => new Date(flagMs(player) - ms);

// Fictional training case (ban timeline of 2026-09-23), not real records.
const REELS = [
  {
    title: 'Himass handcam POV, Erangel final circle',
    player: 'himass',
    stage: 'grand-final',
    zone: 'SEA',
    fps: 59.8,
    verticalRecoilDeg: 14.2,
    syncOffsetMs: 0,
    recordedAt: before('himass', 1200),
  },
  {
    title: 'TanVuu handcam POV, Miramar compound',
    player: 'tanvuu',
    stage: 'semi-final',
    zone: 'SEA',
    fps: 57.1,
    verticalRecoilDeg: 12.8,
    syncOffsetMs: 18,
    recordedAt: before('tanvuu', 2500),
  },
  {
    title: 'Himass M416 spray telemetry',
    player: 'himass',
    stage: 'group-stage',
    zone: 'EU',
    fps: 60,
    verticalRecoilDeg: 15.6,
    syncOffsetMs: 4,
    recordedAt: before('himass', 86_400_000),
  },
  {
    title: 'TanVuu Beryl burst, handcam sync',
    player: 'tanvuu',
    stage: 'grand-final',
    zone: 'NA',
    fps: 53.4,
    verticalRecoilDeg: 18.9,
    syncOffsetMs: 46,
    recordedAt: before('tanvuu', 1_800_000),
  },
];

// Idempotent upsert keyed by videoUrl: older reels gain the telemetry
// fields, endorsements are never reset.
export async function seedReels() {
  for (const [i, reel] of REELS.entries()) {
    const videoUrl = `/reels/reel-${i + 1}.webm`;
    await EvidenceReel.updateOne(
      { videoUrl },
      { $set: { ...reel, videoUrl } },
      { upsert: true, runValidators: true }
    );
  }
}
