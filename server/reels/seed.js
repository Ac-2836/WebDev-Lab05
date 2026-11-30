import { EvidenceReel } from './model.js';

const REELS = [
  { title: 'Himass handcam POV, Erangel final circle', verticalRecoilDeg: 2.4 },
  { title: 'TanVuu handcam POV, Miramar compound', verticalRecoilDeg: 2.1 },
  { title: 'Himass M416 spray telemetry', fps: 144, verticalRecoilDeg: 1.9 },
  { title: 'TanVuu Beryl burst, handcam sync', verticalRecoilDeg: 3.2 },
];

// Idempotent: inserts the sample reels only into an empty collection.
export async function seedReels() {
  if (await EvidenceReel.exists({})) return;
  await EvidenceReel.insertMany(
    REELS.map((r, i) => ({ ...r, videoUrl: `/reels/reel-${i + 1}.webm` }))
  );
}
