import { useEffect, useRef, useState } from 'react';
import { Pause, Play, ThumbsUp } from 'lucide-react';
import { endorseReel } from '../api/reels.js';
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
      // The server's atomic count is the truth, so show what it returns.
      const updated = await endorseReel(reel._id);
      setEndorsements(updated.endorsements);
      setSend({ status: 'IDLE' });
    } catch (err) {
      setSend({ status: 'ERROR', error: err.message });
    }
  };

  const ticker = `${reel.title} • ${reel.fps} FPS • vertical recoil ${
    reel.verticalRecoilDeg
  }° • #JusticeForHimassTanVuu • `;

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
          aria-busy={send.status === 'SENDING'}
        >
          <ThumbsUp aria-hidden='true' /> Endorse{' '}
          <output aria-live='polite'>{endorsements}</output>
        </button>
      </p>
      {send.status === 'ERROR' && (
        <p className={styles.error} role='alert'>
          Endorsement failed: {send.error}
        </p>
      )}
    </article>
  );
}
