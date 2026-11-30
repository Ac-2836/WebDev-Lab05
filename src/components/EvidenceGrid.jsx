import { useId, useMemo } from 'react';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import { EVIDENCE_TAGS } from '../data/evidence.js';
import { paginate } from './paginate.js';
import styles from './EvidenceGrid.module.css';

export function EvidenceGrid() {
  const { evidenceList, filterTag, currentPage, pageSize } = useAppState();
  const dispatch = useAppDispatch();
  const filterId = useId();

  // Derived in render: no secondary useEffect, no sliced copy in state.
  const { items, totalPages, page } = useMemo(
    () => paginate(evidenceList, { filterTag, page: currentPage, pageSize }),
    [evidenceList, filterTag, currentPage, pageSize]
  );

  return (
    <section className={styles.container} aria-labelledby='evidence-heading'>
      <h2 id='evidence-heading'>Evidence archive</h2>
      <p className={styles.toolbar}>
        <label htmlFor={filterId}>Filter by tag</label>
        <select
          id={filterId}
          value={filterTag}
          onChange={(e) =>
            dispatch({ type: 'SET_FILTER', tag: e.target.value })
          }
        >
          <option value=''>All evidence</option>
          {EVIDENCE_TAGS.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
      </p>
      <ul className={styles.grid}>
        {items.map((item) => (
          <li key={item._id}>
            <EvidenceCard data={item} />
          </li>
        ))}
      </ul>
      <nav className={styles.pager} aria-label='Evidence pages'>
        <button
          type='button'
          disabled={page === 1}
          onClick={() => dispatch({ type: 'SET_PAGE', page: page - 1 })}
        >
          Previous
        </button>
        <output aria-live='polite'>
          Page {page} of {totalPages}
        </output>
        <button
          type='button'
          disabled={page === totalPages}
          onClick={() => dispatch({ type: 'SET_PAGE', page: page + 1 })}
        >
          Next
        </button>
      </nav>
    </section>
  );
}

function EvidenceCard({ data }) {
  return (
    <article className={styles.card}>
      <h3>{data.title}</h3>
      <dl>
        <dt>Player</dt>
        <dd>{data.player}</dd>
        <dt>Tag</dt>
        <dd>{data.tag}</dd>
        <dt>FPS</dt>
        <dd>{data.fps}</dd>
        <dt>Vertical recoil</dt>
        <dd>{data.verticalRecoilDeg}°</dd>
      </dl>
    </article>
  );
}
