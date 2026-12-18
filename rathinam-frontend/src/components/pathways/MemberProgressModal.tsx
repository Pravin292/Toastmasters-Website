import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { LevelPill, STATE_LABEL } from './LevelPill';
import { progressApi } from '../../api/progressApi';
import { MemberProgress } from '../../types';

const LEVEL_NAMES = ['Mastering Fundamentals', 'Learning Your Style', 'Increasing Knowledge', 'Building Skills', 'Demonstrating Expertise'];
const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

interface Props {
  member: MemberProgress | null;
  canEdit: boolean;
  onClose: () => void;
  onChanged: () => void;
}

/** One member's level-by-level progress, with the source of each verified level. Officers can record or remove levels. */
export const MemberProgressModal: React.FC<Props> = ({ member, canEdit, onClose, onChanged }) => {
  const [level, setLevel] = useState<number | null>(null);
  const [date, setDate] = useState('');
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setLevel(null);
      setDate('');
      setRef('');
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not save.');
    } finally {
      setBusy(false);
    }
  };

  if (!member) return <Modal isOpen={false} onClose={onClose} title="" children={null} />;
  return (
    <Modal isOpen onClose={onClose} title={member.memberName}>
      <p className="progress-modal-path">
        {member.pathwayName ? <strong>{member.pathwayName}</strong> : 'No pathway recorded yet'}
        {' · '}
        {member.completedLevels} of 5 levels verified
        {member.lastVerified && ` · last verified ${new Date(member.lastVerified).toLocaleDateString()}`}
      </p>
      {error && <ErrorMessage message={error} />}
      <ol className="progress-levels">
        {member.levels.map((l) => (
          <li key={l.level} className={`progress-level is-${l.state.toLowerCase().replace('_', '-')}`}>
            <LevelPill state={l.state} level={l.level} />
            <div className="progress-level-text">
              <strong>Level {l.level}: {LEVEL_NAMES[l.level - 1]}</strong>
              <span>
                {STATE_LABEL[l.state]}
                {l.completedOn && ` · ${fmt(l.completedOn)}`}
                {l.source && ` · ${l.source === 'CSV_IMPORT' ? 'Imported' : l.source === 'MANUAL' ? 'Entered by an officer' : l.source}`}
                {l.sourceRef && ` (${l.sourceRef})`}
              </span>
            </div>
            {canEdit && member.pathwayCode && (
              <div className="progress-level-actions">
                {l.state !== 'COMPLETED' && (
                  <Button variant="secondary" onClick={() => setLevel(l.level)}>Record as verified</Button>
                )}
                {l.recordId && (
                  <Button variant="secondary" disabled={busy} onClick={() => act(() => progressApi.deleteRecord(l.recordId!))}>Remove record</Button>
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
      {canEdit && level !== null && member.pathwayCode && (
        <form
          className="gallery-form progress-verify"
          onSubmit={(e) => {
            e.preventDefault();
            act(() => progressApi.verifyLevel({ memberId: member.memberId, pathwayCode: member.pathwayCode!, level, completedOn: date || undefined, sourceRef: ref || undefined }));
          }}
        >
          <strong>Level {level}: record as verified</strong>
          <label>Completion date (if known)<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <label>Where you checked it<input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={300} placeholder="e.g. Club Central, Education report" /></label>
          <div className="gallery-form-actions">
            <Button type="submit" variant="gold" disabled={busy}>Save as verified</Button>
            <Button type="button" variant="secondary" onClick={() => setLevel(null)}>Cancel</Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
