import { Volume2, VolumeX } from 'lucide-react';

interface Props {
  progress: number;
  ready: boolean;
  onBegin: (withSound: boolean) => void;
  onSkip: () => void;
}

/** Loading, then the choice to begin with or without sound. Nothing plays until the visitor chooses. */
export function IntroGate({ progress, ready, onBegin, onSkip }: Props) {
  const pct = Math.round(progress * 100);
  return (
    <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title">
      <div className="gate__inner">
        <p id="gate-title" className="gate__title">Rathinam Toastmasters Club</p>
        <p className="gate__lead">A short journey from the Solar System to our campus in Coimbatore. About 40 seconds.</p>
        <div className="gate__progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Loading the introduction">
          <span style={{ transform: `scaleX(${progress})` }} />
        </div>
        <p className="gate__status" aria-live="polite">{ready ? 'Ready.' : `Loading imagery ${pct}%`}</p>
        <div className="gate__actions" data-ready={ready || undefined}>
          <button type="button" className="gate__btn gate__btn--primary" disabled={!ready} onClick={() => onBegin(true)}>
            <Volume2 size={18} strokeWidth={1.6} aria-hidden="true" />
            Begin with sound
          </button>
          <button type="button" className="gate__btn" disabled={!ready} onClick={() => onBegin(false)}>
            <VolumeX size={18} strokeWidth={1.6} aria-hidden="true" />
            Begin without sound
          </button>
        </div>
        <button type="button" className="gate__skip" onClick={onSkip}>Skip the introduction</button>
      </div>
    </div>
  );
}
