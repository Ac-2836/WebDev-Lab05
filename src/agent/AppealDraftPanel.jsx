import { useState } from 'react';
import { postMessage } from '../api/chat.js';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import styles from './AppealDraftPanel.module.css';

const OUTCOME_LABELS = {
  'lift-ban': 'Lift the ban',
  'reduce-ban': 'Reduce the ban',
  review: 'Manual review',
};

// The agent only stages; a human reads the draft and decides to send it.
export function AppealDraftPanel({ roomId, roomLabel, signedIn }) {
  const { appealDraft } = useAppState();
  const dispatch = useAppDispatch();
  const [send, setSend] = useState({ status: 'IDLE' });
  if (!appealDraft) return null;

  const outcome = OUTCOME_LABELS[appealDraft.outcome];
  const handleSend = async () => {
    setSend({ status: 'SENDING' });
    try {
      const saved = await postMessage(
        roomId,
        `[Appeal draft · ${outcome}] ${appealDraft.text}`
      );
      dispatch({ type: 'APPEND_MESSAGE', payload: saved });
      dispatch({ type: 'CLEAR_APPEAL_DRAFT' });
      setSend({ status: 'IDLE' });
    } catch (err) {
      setSend({ status: 'ERROR', error: err.message });
    }
  };

  return (
    <section className={styles.panel} aria-labelledby='draft-heading'>
      <h4 id='draft-heading'>Agent draft: review before sending</h4>
      <p role='status' className={styles.note}>
        An AI agent staged this appeal. Nothing has been posted.
      </p>
      <dl className={styles.meta}>
        <dt>Requested outcome</dt>
        <dd>{outcome}</dd>
        <dt>Reel</dt>
        <dd>{appealDraft.reelId}</dd>
      </dl>
      <blockquote className={styles.text}>{appealDraft.text}</blockquote>
      <p className={styles.actions}>
        <button
          type='button'
          onClick={handleSend}
          disabled={!signedIn || send.status === 'SENDING'}
        >
          Send to {roomLabel}
        </button>
        <button
          type='button'
          onClick={() => dispatch({ type: 'CLEAR_APPEAL_DRAFT' })}
        >
          Discard
        </button>
      </p>
      {!signedIn && <p className={styles.note}>Sign in to send the draft.</p>}
      {send.status === 'ERROR' && (
        <p role='alert'>Draft not sent: {send.error}</p>
      )}
    </section>
  );
}
