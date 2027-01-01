import { useEffect, useRef, useState } from 'react';

interface StopwatchProps {
  onBack: () => void;
}

interface SupersetStep {
  id: string;
  text: string;
  color: string;
}

interface SupersetConfig {
  enabled: boolean;
  steps: SupersetStep[];
}

const STORAGE_KEY = 'minimal-grid-stopwatch-config';

const PRESET_STEPS: SupersetStep[] = [
  { id: 'push-ups', text: 'Next: Push Ups', color: '#8f1d1d' },
  { id: 'pull-ups', text: 'Next: Pull Ups', color: '#0a0b0d' },
];

const DEFAULT_CONFIG: SupersetConfig = {
  enabled: false,
  steps: PRESET_STEPS,
};

function loadConfig(): SupersetConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<SupersetConfig>;
    if (
      typeof parsed.enabled !== 'boolean' ||
      !Array.isArray(parsed.steps) ||
      parsed.steps.length === 0
    ) {
      return DEFAULT_CONFIG;
    }
    return {
      enabled: parsed.enabled,
      steps: parsed.steps.map((s, i) => ({
        id: typeof s.id === 'string' ? s.id : `step-${i}`,
        text: typeof s.text === 'string' ? s.text : '',
        color: typeof s.color === 'string' ? s.color : '#0a0b0d',
      })),
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

function isLightColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6;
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
  const [config, setConfig] = useState<SupersetConfig>(loadConfig);
  const [stepIndex, setStepIndex] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota or privacy mode errors
    }
  }, [config]);

  const activeStep =
    config.enabled && config.steps.length > 0
      ? config.steps[stepIndex % config.steps.length]
      : null;

  const lightBg = activeStep ? isLightColor(activeStep.color) : false;

  const handleRestart = () => {
    if (settingsOpen) return;
    startRef.current = performance.now();
    setElapsed(0);
    if (config.enabled && config.steps.length > 1) {
      setStepIndex((prev) => (prev + 1) % config.steps.length);
    }
  };

  const applyPreset = () => {
    setConfig({
      enabled: true,
      steps: PRESET_STEPS.map((s) => ({ ...s })),
    });
    setStepIndex(0);
  };

  const updateStep = (id: string, patch: Partial<Pick<SupersetStep, 'text' | 'color'>>) => {
    setConfig((prev) => ({
      ...prev,
      steps: prev.steps.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const addStep = () => {
    setConfig((prev) => ({
      ...prev,
      steps: [
        ...prev.steps,
        {
          id: `step-${Date.now()}`,
          text: `Step ${prev.steps.length + 1}`,
          color: prev.steps.length % 2 === 0 ? '#8f1d1d' : '#0a0b0d',
        },
      ],
    }));
  };

  const removeStep = (id: string) => {
    setConfig((prev) => {
      if (prev.steps.length <= 1) return prev;
      const nextSteps = prev.steps.filter((s) => s.id !== id);
      if (stepIndex >= nextSteps.length) setStepIndex(0);
      return { ...prev, steps: nextSteps };
    });
  };

  return (
    <main
      className={`stopwatch-shell stopwatch-shell--tap${lightBg ? ' stopwatch-shell--light' : ''}`}
      style={activeStep ? { backgroundColor: activeStep.color } : undefined}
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

        <button
          type="button"
          className="back-btn"
          aria-label="Configure superset alternating colors and labels"
          onClick={(e) => {
            e.stopPropagation();
            setSettingsOpen(true);
          }}
        >
          <span>{config.enabled ? 'Sets: On' : 'Sets'}</span>
        </button>
      </header>

      <section className="stopwatch-center">
        {activeStep && activeStep.text.trim() !== '' && (
          <div className="stopwatch-step-label">{activeStep.text}</div>
        )}
        <time className="stopwatch-display" aria-live="off">
          {formatTime(elapsed)}
        </time>
      </section>

      <footer className="stopwatch-hint" aria-hidden="true">
        {config.enabled ? 'Tap anywhere to switch & restart' : 'Tap anywhere to restart'}
      </footer>

      {settingsOpen && (
        <div
          className="config-backdrop"
          onClick={(e) => {
            e.stopPropagation();
            setSettingsOpen(false);
          }}
        >
          <div
            className="config-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Alternating sets configuration"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="config-row config-row--head">
              <span className="config-title">Alternating sets</span>
              <button
                type="button"
                role="switch"
                aria-checked={config.enabled}
                className={`toggle-pill${config.enabled ? ' toggle-pill--on' : ''}`}
                onClick={() => {
                  setConfig((prev) => ({ ...prev, enabled: !prev.enabled }));
                  setStepIndex(0);
                }}
              >
                {config.enabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="config-steps">
              {config.steps.map((step, index) => (
                <div key={step.id} className="config-step-row">
                  <input
                    type="color"
                    className="color-input"
                    value={step.color}
                    aria-label={`Color for step ${index + 1}`}
                    onChange={(e) => updateStep(step.id, { color: e.target.value })}
                  />
                  <input
                    type="text"
                    className="text-input"
                    value={step.text}
                    placeholder={`Step ${index + 1}`}
                    aria-label={`Text for step ${index + 1}`}
                    onChange={(e) => updateStep(step.id, { text: e.target.value })}
                  />
                  <button
                    type="button"
                    className="icon-remove-btn"
                    disabled={config.steps.length <= 1}
                    aria-label={`Remove step ${index + 1}`}
                    onClick={() => removeStep(step.id)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="config-actions">
              <button type="button" className="config-chip-btn" onClick={addStep}>
                + Add step
              </button>
              <button type="button" className="config-chip-btn" onClick={applyPreset}>
                Preset: Push ups / Pull ups
              </button>
            </div>

            <button
              type="button"
              className="config-done-btn"
              onClick={() => setSettingsOpen(false)}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
