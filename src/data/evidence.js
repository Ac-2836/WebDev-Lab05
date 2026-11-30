// Fictional evidence archive for the #JusticeForHimassTanVuu storyline.
export const EVIDENCE_TAGS = ['recoil', 'handcam', 'telemetry'];

const ROWS = [
  ['ev-01', 'himass', 'recoil', 'M416 spray, 6x scope, no grip', 60, 2.4],
  ['ev-02', 'tanvuu', 'handcam', 'Handcam POV, Erangel final circle', 60, 2.1],
  ['ev-03', 'himass', 'telemetry', 'Input log vs. frame timing', 144, 1.9],
  ['ev-04', 'tanvuu', 'recoil', 'Beryl M762 burst, 3x scope', 60, 3.2],
  ['ev-05', 'himass', 'handcam', 'Handcam POV, Miramar compound', 60, 2.6],
  ['ev-06', 'tanvuu', 'telemetry', 'Mouse DPI and polling audit', 240, 2.0],
  ['ev-07', 'himass', 'recoil', 'AUG spray transfer, 4x scope', 60, 2.2],
  ['ev-08', 'tanvuu', 'handcam', 'Handcam POV, Sanhok bridge', 60, 2.8],
  ['ev-09', 'himass', 'telemetry', 'Anti-cheat kernel report', 60, 1.7],
  ['ev-10', 'tanvuu', 'recoil', 'ACE32 long spray, red dot', 60, 2.9],
  ['ev-11', 'himass', 'handcam', 'Handcam POV, scrim day 2', 60, 2.3],
  ['ev-12', 'tanvuu', 'telemetry', 'Network jitter trace', 144, 2.5],
  ['ev-13', 'himass', 'recoil', 'Groza close range, iron sight', 60, 3.5],
  ['ev-14', 'tanvuu', 'handcam', 'Handcam POV, grand final', 60, 2.7],
];

export const EVIDENCE = ROWS.map(
  ([_id, player, tag, title, fps, verticalRecoilDeg]) => ({
    _id,
    player,
    tag,
    title,
    fps,
    verticalRecoilDeg,
  })
);
