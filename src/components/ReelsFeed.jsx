import { useEffect, useState } from 'react';
import { fetchReels } from '../api/reels.js';
import { ReelCard } from './ReelCard.jsx';
import styles from './Reels.module.css';

export function ReelsFeed() {
  const [load, setLoad] = useState({ status: 'LOADING', reels: [] });

  useEffect(() => {
    const controller = new AbortController();
    fetchReels(controller.signal)
      .then((reels) => setLoad({ status: 'SUCCESS', reels }))
      .catch((err) => {
        if (controller.signal.aborted) return;
        setLoad({ status: 'ERROR', reels: [], error: err.message });
      });
    return () => controller.abort();
  }, []);

  return (
    <section
      className={styles.section}
      aria-labelledby='reels-heading'
      aria-busy={load.status === 'LOADING'}
    >
      <h2 id='reels-heading'>Handcam POV reels</h2>
      <p className={styles.note}>
        Fictional training case (ban timeline of 23 Sep 2026), not real
        records.
      </p>
      {load.status === 'ERROR' && (
        <p role='alert'>Could not load reels: {load.error}</p>
      )}
      <div className={styles.feed}>
        {load.reels.map((reel) => (
          <ReelCard key={reel._id} reel={reel} />
        ))}
      </div>
    </section>
  );
}
