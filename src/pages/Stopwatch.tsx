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
  const [running, setRunning] = useState(false);
  const startRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    startRef.current = performance.now() - elapsed;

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const handleReset = () => {
    setRunning(false);
    setElapsed(0);
  };

  return (
    <main className="stopwatch-shell" aria-label="Stopwatch">
      <header className="stopwatch-header">
        <button type="button" className="back-btn" onClick={onBack}>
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

      <div className="stopwatch-controls">
        <button
          type="button"
          className="ctrl-btn ctrl-btn--primary"
          onClick={() => setRunning((prev) => !prev)}
        >
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          type="button"
          className="ctrl-btn"
          onClick={handleReset}
          disabled={elapsed === 0 && !running}
        >
          Reset
        </button>
      </div>
    </main>
  );
}
