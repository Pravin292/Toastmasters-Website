import { Volume2, VolumeX } from 'lucide-react';

/** Sound and skip, always within reach while the film plays. */
export function IntroControls({ muted, canSound, onToggleSound, onSkip }: { muted: boolean; canSound: boolean; onToggleSound: () => void; onSkip: () => void }) {
  return (
    <div className="intro-controls">
      {canSound && (
        <button type="button" className="intro-controls__btn" aria-pressed={!muted} onClick={onToggleSound}>
          {muted ? <VolumeX size={16} strokeWidth={1.6} aria-hidden="true" /> : <Volume2 size={16} strokeWidth={1.6} aria-hidden="true" />}
          {muted ? 'Sound off' : 'Sound on'}
        </button>
      )}
      <button type="button" className="intro-controls__btn" onClick={onSkip}>Skip intro</button>
    </div>
  );
}
