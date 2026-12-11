import { useId } from 'react';
import { useAppDispatch } from '../context/AppProvider.jsx';
import { PLAYERS, STAGES } from '../context/url-state.js';
import styles from './Reels.module.css';

const LABELS = {
  himass: 'Himass',
  tanvuu: 'TanVuu',
  'group-stage': 'Group stage',
  'semi-final': 'Semi-final',
  'grand-final': 'Grand final',
};

export function ReelFilters({ filters, shown, total }) {
  const dispatch = useAppDispatch();
  const playerId = useId();
  const stageId = useId();
  const set = (key) => (e) =>
    dispatch({ type: 'SET_REEL_FILTER', key, value: e.target.value });

  return (
    <form className={styles.filters} aria-label='Filter reels'>
      <label htmlFor={playerId}>Player</label>
      <select id={playerId} value={filters.player} onChange={set('player')}>
        <option value=''>All players</option>
        {PLAYERS.map((p) => (
          <option key={p} value={p}>
            {LABELS[p]}
          </option>
        ))}
      </select>
      <label htmlFor={stageId}>Stage</label>
      <select id={stageId} value={filters.stage} onChange={set('stage')}>
        <option value=''>All stages</option>
        {STAGES.map((s) => (
          <option key={s} value={s}>
            {LABELS[s]}
          </option>
        ))}
      </select>
      <output aria-live='polite'>
        {shown} of {total} reels
      </output>
    </form>
  );
}
