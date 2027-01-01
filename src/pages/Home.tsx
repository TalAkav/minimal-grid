interface HomeProps {
  onOpenStopwatch: () => void;
  onOpenEngine: () => void;
}

const PLACEHOLDER_INDICES = ['03', '04', '05', '06', '07', '08'];

export default function Home({ onOpenStopwatch, onOpenEngine }: HomeProps) {
  return (
    <main className="home-shell" aria-label="Apps grid">
      <button
        type="button"
        className="tile tile--active"
        onClick={onOpenStopwatch}
        aria-label="Open Stopwatch"
      >
        <svg
          className="tile__icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l2.5 1.5" />
          <path d="M9 2h6" />
          <path d="M12 2v3" />
        </svg>
        <span className="tile__title">Stopwatch</span>
      </button>

      <button
        type="button"
        className="tile tile--active"
        onClick={onOpenEngine}
        aria-label="Open Engine Cutaway Visualizer"
      >
        <svg
          className="tile__icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="6" y="3" width="12" height="9" rx="2" />
          <line x1="12" y1="12" x2="12" y2="18.5" />
          <circle cx="12" cy="20" r="2" />
          <line x1="9" y1="6.5" x2="15" y2="6.5" />
        </svg>
        <span className="tile__title">Engine</span>
      </button>

      {PLACEHOLDER_INDICES.map((index) => (
        <div
          key={index}
          className="tile tile--placeholder"
          aria-hidden="true"
        >
          <span className="tile__index">{index}</span>
        </div>
      ))}
    </main>
  );
}
