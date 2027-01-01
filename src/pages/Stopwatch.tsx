import { useEffect, useRef, useState } from 'react';

interface StopwatchProps {
  onBack: () => void;
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const centiseconds = Math.floor((ms % 1000) / 10);

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(
    2,
    '0'
  )}.${String(centiseconds).padStart(2, '0')}`;
}

export default function Stopwatch({ onBack }: StopwatchProps) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef<number>(performance.now());
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    startRef.current = performance.now();

    const tick = (now: number) => {
      setElapsed(now - startRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const handleRestart = () => {
    startRef.current = performance.now();
    setElapsed(0);
  };

  return (
    <main
      className="stopwatch-shell stopwatch-shell--tap"
      aria-label="Stopwatch"
      onClick={handleRestart}
    >
      <header className="stopwatch-header">
        <button
          type="button"
          className="back-btn"
          onClick={(e) => {
            e.stopPropagation();
            onBack();
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
          <span>Back</span>
        </button>
        <span className="stopwatch-label">Stopwatch</span>
      </header>

      <section className="stopwatch-center">
        <time className="stopwatch-display" aria-live="off">
          {formatTime(elapsed)}
        </time>
      </section>

      <footer className="stopwatch-hint" aria-hidden="true">
        Tap anywhere to restart
      </footer>
    </main>
  );
}
