import { useEffect, useId, useRef, useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { LogIn, LogOut, Menu, Send } from 'lucide-react';
import { AppealDraftPanel } from '../agent/AppealDraftPanel.jsx';
import { fetchMessages, postMessage } from '../api/chat.js';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import { ROOMS, TEXT_MAX } from '../data/rooms.js';
import { useAuthUser } from '../hooks/useAuthUser.js';
import { useRealtimeRoom } from '../hooks/useRealtimeRoom.js';
import { auth, googleProvider } from '../lib/firebase.js';
import styles from './ChatWorkspace.module.css';

export function ChatWorkspace() {
  const { activeRoom, messages } = useAppState();
  const dispatch = useAppDispatch();
  const user = useAuthUser();
  const [load, setLoad] = useState({ status: 'LOADING' });

  useRealtimeRoom(activeRoom);

  useEffect(() => {
    const controller = new AbortController();
    setLoad({ status: 'LOADING' });
    fetchMessages(activeRoom, controller.signal)
      .then((list) => {
        dispatch({ type: 'SET_MESSAGES', messages: list });
        setLoad({ status: 'SUCCESS' });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setLoad({ status: 'ERROR', error: err.message });
      });
    return () => controller.abort();
  }, [activeRoom, dispatch]);

  const room = ROOMS.find((r) => r.id === activeRoom) ?? ROOMS[0];

  return (
    <section className={styles.workspace} aria-labelledby='chat-heading'>
      <h2 id='chat-heading'>Real-time chat</h2>
      <div className={styles.layout}>
        <div className={styles.side}>
          <AuthPanel user={user} />
          <RoomDrawer room={room} />
        </div>
        <article className={styles.room} aria-labelledby='room-heading'>
          <h3 id='room-heading'>{room.label}</h3>
          {load.status === 'ERROR' && (
            <p role='alert'>Could not load messages: {load.error}</p>
          )}
          {/* Scrollable region: tabIndex lets keyboard users scroll it. */}
          <ol
            className={styles.log}
            tabIndex={0}
            aria-live='polite'
            aria-busy={load.status === 'LOADING'}
            aria-label={`Messages in ${room.label}`}
          >
            {messages.map((m) => (
              <li key={m._id}>
                <p className={styles.meta}>
                  <strong>{m.senderName}</strong>{' '}
                  <time dateTime={m.createdAt}>
                    {new Date(m.createdAt).toLocaleTimeString()}
                  </time>
                </p>
                <p className={styles.text}>{m.text}</p>
              </li>
            ))}
          </ol>
          <AppealDraftPanel
            roomId={activeRoom}
            roomLabel={room.label}
            signedIn={Boolean(user)}
          />
          <Composer roomId={activeRoom} signedIn={Boolean(user)} />
        </article>
      </div>
    </section>
  );
}

// Slide 32: below 600 px of the chat container the room list becomes a
// drawer behind a toggle. aria-expanded belongs on the toggle (a nav may
// not carry it), so the drawer mirrors the state in data-expanded.
function RoomDrawer({ room }) {
  const { activeRoom } = useAppState();
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);
  const drawerId = useId();

  const close = () => {
    setOpen(false);
    toggleRef.current?.focus();
  };
  const pick = (roomId) => {
    dispatch({ type: 'SET_ROOM', roomId });
    close();
  };

  return (
    <>
      <button
        ref={toggleRef}
        type='button'
        className={styles.drawerToggle}
        aria-expanded={open}
        aria-controls={drawerId}
        onClick={() => setOpen((o) => !o)}
      >
        <Menu aria-hidden='true' /> Rooms: {room.label}
      </button>
      <nav
        id={drawerId}
        className={styles.drawer}
        data-expanded={open}
        aria-label='Rooms'
        onKeyDown={(e) => {
          if (e.key === 'Escape' && open) close();
        }}
      >
        <ul className={styles.rooms}>
          {ROOMS.map((r) => (
            <li key={r.id}>
              <button
                type='button'
                aria-pressed={r.id === activeRoom}
                onClick={() => pick(r.id)}
              >
                {r.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

function AuthPanel({ user }) {
  const [error, setError] = useState('');
  if (user === undefined) {
    return (
      <p className={styles.auth} aria-busy='true'>
        Checking sign-in…
      </p>
    );
  }

  const signIn = () =>
    signInWithPopup(auth, googleProvider).catch((err) =>
      setError(err.message)
    );

  return (
    <p className={styles.auth}>
      {user ? (
        <>
          Signed in as <strong>{user.displayName ?? user.email}</strong>
          <button type='button' onClick={() => signOut(auth)}>
            <LogOut aria-hidden='true' /> Sign out
          </button>
        </>
      ) : (
        <button type='button' onClick={signIn}>
          <LogIn aria-hidden='true' /> Sign in with Google
        </button>
      )}
      {error && <span role='alert'>{error}</span>}
    </p>
  );
}

function Composer({ roomId, signedIn }) {
  const dispatch = useAppDispatch();
  const id = useId();
  const [text, setText] = useState('');
  const [send, setSend] = useState({ status: 'IDLE' });
  const trimmed = text.trim();
  const invalid = !trimmed || trimmed.length > TEXT_MAX;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (invalid) return;
    setSend({ status: 'SENDING' });
    try {
      const saved = await postMessage(roomId, trimmed);
      // Show it now; the stream echo with the same _id is dropped.
      dispatch({ type: 'APPEND_MESSAGE', payload: saved });
      setText('');
      setSend({ status: 'IDLE' });
    } catch (err) {
      setSend({ status: 'ERROR', error: err.message });
    }
  };

  return (
    <form className={styles.composer} onSubmit={handleSubmit}>
      <fieldset disabled={!signedIn || send.status === 'SENDING'}>
        <label htmlFor={id}>
          {signedIn ? 'Message' : 'Sign in to send a message'}
        </label>
        <p className={styles.row}>
          <input
            id={id}
            value={text}
            maxLength={TEXT_MAX}
            autoComplete='off'
            onChange={(e) => setText(e.target.value)}
          />
          <button type='submit' disabled={invalid} aria-label='Send message'>
            <Send aria-hidden='true' />
          </button>
        </p>
      </fieldset>
      {send.status === 'ERROR' && (
        <p role='alert'>Message not sent: {send.error}</p>
      )}
    </form>
  );
}
