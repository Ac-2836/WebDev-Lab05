import { useMemo } from 'react';
import { calcZoneDelta, telemetryBadge } from './telemetry.js';
import styles from './RecoilTelemetryHud.module.css';

const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

// Slide 30: derived frame metrics over the 60 fps handcam overlay.
export function RecoilTelemetryHud({ telemetry, zone }) {
  const { fps, verticalRecoilDeg, syncOffsetMs } = telemetry;
  const regionalVariance = useMemo(
    () => calcZoneDelta(verticalRecoilDeg, zone),
    [verticalRecoilDeg, zone]
  );
  const badgeState = telemetryBadge(fps);

  // A named group, not a landmark: one per reel would flood the landmark
  // list with identical "Recoil telemetry" entries.
  return (
    <div
      className={styles.hud}
      role='group'
      aria-label={`Recoil telemetry: ${telemetry.title}`}
    >
      <p className={`${styles.badge} ${styles[badgeState]}`}>{badgeState}</p>
      <dl className={styles.metrics}>
        <dt>fps</dt>
        <dd>{fps.toFixed(1)}</dd>
        <dt>Vertical recoil</dt>
        <dd>{verticalRecoilDeg.toFixed(1)}°</dd>
        <dt>Sync offset</dt>
        <dd>{syncOffsetMs} ms</dd>
        <dt>{zone} delta</dt>
        <dd>
          {regionalVariance === null ? 'n/a' : `${signed(regionalVariance)}°`}
        </dd>
      </dl>
    </div>
  );
}
