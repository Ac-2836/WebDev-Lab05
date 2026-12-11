import { useEffect, useState } from 'react';
import { fetchReels } from '../api/reels.js';
import { useAppState } from '../context/AppProvider.jsx';
import { ReelCard } from './ReelCard.jsx';
import { ReelFilters } from './ReelFilters.jsx';
import styles from './Reels.module.css';

export function ReelsFeed() {
  const [load, setLoad] = useState({ status: 'LOADING', reels: [] });
  const { reelFilters } = useAppState();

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

  // Derived in render from the fetched list and the URL filters.
  const { player, stage } = reelFilters;
  const visible = load.reels.filter(
    (r) => (!player || r.player === player) && (!stage || r.stage === stage)
  );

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
      <ReelFilters
        filters={reelFilters}
        shown={visible.length}
        total={load.reels.length}
      />
      {load.status === 'ERROR' && (
        <p role='alert'>Could not load reels: {load.error}</p>
      )}
      {load.status === 'SUCCESS' && visible.length === 0 ? (
        <p className={styles.empty}>No reels match these filters.</p>
      ) : (
        <div className={styles.feed}>
          {visible.map((reel) => (
            <ReelCard key={reel._id} reel={reel} />
          ))}
        </div>
      )}
    </section>
  );
}
