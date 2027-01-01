interface EngineProps {
  onBack: () => void;
}

export default function Engine({ onBack }: EngineProps) {
  return (
    <div className="engine-shell">
      <header className="engine-header">
        <button
          type="button"
          className="back-btn"
          onClick={onBack}
          aria-label="Back to grid"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          <span>Grid</span>
        </button>
        <span className="stopwatch-label">ICE Cutaway</span>
      </header>
      <iframe
        src="/engine/index.html"
        title="ICE Cutaway — Internal Combustion Engine Visualizer"
        className="engine-frame"
      />
    </div>
  );
}
