import { useEffect, useRef, useState } from 'react';
import { Pause, Play, ThumbsUp } from 'lucide-react';
import { signReel } from '../api/reels.js';
import { auth } from '../lib/firebase.js';
import { signInWithGoogle } from '../lib/sign-in.js';
import { RecoilTelemetryHud } from './RecoilTelemetryHud.jsx';
import styles from './Reels.module.css';

export function ReelCard({ reel }) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const [muted, setMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [endorsements, setEndorsements] = useState(reel.endorsements);
  const [send, setSend] = useState({ status: 'IDLE' });

  // Play when 75% visible, pause offscreen to free the decoder.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          videoRef.current?.play().catch((err) => {
            console.debug('Autoplay blocked', err);
            setMuted(true);
          });
        } else {
          videoRef.current?.pause();
        }
      },
      { threshold: 0.75 }
    );
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (video.paused) video.play().catch(() => setMuted(true));
    else video.pause();
  };

  const handleEndorse = async () => {
    setSend({ status: 'SENDING' });
    try {
      // Signing needs an account: sign-in starts from this click (popup,
      // or a redirect where popups are blocked).
      if (!auth.currentUser) await signInWithGoogle();
      const result = await signReel(reel._id);
      // The server's atomic count is the truth, so show what it returns.
      if (result.reel) setEndorsements(result.reel.endorsements);
      setSend({ status: result.status });
    } catch (err) {
      setSend({ status: 'ERROR', error: err.message });
    }
  };
  const signed = send.status === 'SIGNED' || send.status === 'ALREADY';

  const ticker = `${reel.title} • ${reel.player} • ${reel.stage} • ${
    reel.zone
  } server • #JusticeForHimassTanVuu • `;

  return (
    <article ref={containerRef} className={styles.reel} aria-label={reel.title}>
      <video
        ref={videoRef}
        className={styles.video}
        src={reel.videoUrl}
        muted={muted}
        loop
        playsInline
        preload='metadata'
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
      <div className={styles.ticker} aria-hidden='true'>
        <p className={styles.tickerTrack}>
          <span>{ticker}</span>
          <span>{ticker}</span>
        </p>
      </div>
      <RecoilTelemetryHud telemetry={reel} zone={reel.zone} />
      <h3 className={styles.title}>{reel.title}</h3>
      <p className={styles.actions}>
        <button
          type='button'
          aria-pressed={isPlaying}
          aria-label='Toggle reel playback'
          onClick={togglePlayback}
        >
          {isPlaying ? (
            <Pause aria-hidden='true' />
          ) : (
            <Play aria-hidden='true' />
          )}
        </button>
        <button
          type='button'
          onClick={handleEndorse}
          disabled={signed}
          aria-busy={send.status === 'SENDING'}
        >
          <ThumbsUp aria-hidden='true' /> {signed ? 'Endorsed' : 'Endorse'}{' '}
          <output aria-live='polite'>{endorsements}</output>
        </button>
      </p>
      {send.status === 'ALREADY' && (
        <p className={styles.error} role='status'>
          You have already endorsed this reel.
        </p>
      )}
      {send.status === 'ERROR' && (
        <p className={styles.error} role='alert'>
          Endorsement failed: {send.error}
        </p>
      )}
    </article>
  );
}
