import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Card } from '../common/Card';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { ErrorMessage } from '../common/ErrorMessage';
import { LevelPill, STATE_LABEL } from './LevelPill';
import { MemberProgressModal } from './MemberProgressModal';
import { OfficerTools } from './OfficerTools';
import { useAuth } from '../../context/AuthContext';
import { progressApi } from '../../api/progressApi';
import { LevelState, MemberProgress, ProgressDashboard as Data } from '../../types';

type Sort = 'completed-desc' | 'completed-asc' | 'name';

/** The club's Pathways progress, member by member. Only verified levels count as completed. */
export const ProgressDashboard: React.FC = () => {
  const { isOfficer } = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [pathway, setPathway] = useState('');
  const [sort, setSort] = useState<Sort>('completed-desc');
  const [open, setOpen] = useState<string | null>(null);
  const [tools, setTools] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await progressApi.dashboard());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the progress.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const list = data.members.filter((m) => (!q || m.memberName.toLowerCase().includes(q)) && (!pathway || m.pathwayCode === pathway));
    return [...list].sort((a, b) =>
      sort === 'name'
        ? a.memberName.localeCompare(b.memberName)
        : (sort === 'completed-desc' ? -1 : 1) * (a.completedLevels - b.completedLevels) || a.memberName.localeCompare(b.memberName),
    );
  }, [data, query, pathway, sort]);

  const pathways = useMemo(() => {
    const seen = new Map<string, string>();
    data?.members.forEach((m) => m.pathwayCode && seen.set(m.pathwayCode, m.pathwayName ?? m.pathwayCode));
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [data]);

  const selected: MemberProgress | null = data?.members.find((m) => m.memberId === open) ?? null;

  if (!data) return error ? <ErrorMessage message={error} /> : <LoadingSpinner />;
  const s = data.summary;

  return (
    <div className="progress-dashboard">
      {error && <ErrorMessage message={error} />}

      <div className="progress-tiles">
        <Card flat className="progress-tile"><span>Members tracked</span><strong>{s.membersTracked}</strong></Card>
        <Card flat className="progress-tile"><span>Levels verified complete</span><strong>{s.totalCompletedLevels}</strong></Card>
        <Card flat className="progress-tile"><span>Completed pathways</span><strong>{s.membersWithCompletedPathway}</strong></Card>
        <Card flat className="progress-tile">
          <span>Club progress (verified)</span>
          <strong>{s.clubProgressPercent}%</strong>
          <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.clubProgressPercent} aria-label="Verified club progress"><i style={{ width: `${s.clubProgressPercent}%` }} /></div>
        </Card>
      </div>

      <ul className="progress-legend" aria-label="What the indicators mean">
        {(['COMPLETED', 'IN_PROGRESS', 'NOT_STARTED', 'NOT_VERIFIED', 'NEEDS_REVIEW'] as LevelState[]).map((st) => (
          <li key={st}><LevelPill state={st} showLabel /></li>
        ))}
      </ul>
      <p className="officer-hint">
        {isOfficer
          ? 'A level counts as completed only when it has been verified. Self-reported progress and unconfirmed imports show as "Not verified".'
          : 'You can see your own progress here. Club members’ education records are visible to club officers only.'}
      </p>

      <Card flat className="gallery-filters">
        <label className="progress-search">
          Member
          <span><Search size={16} aria-hidden="true" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name" aria-label="Search members by name" /></span>
        </label>
        <label>
          Pathway
          <select value={pathway} onChange={(e) => setPathway(e.target.value)}>
            <option value="">All pathways</option>
            {pathways.map(([code, name]) => (<option key={code} value={code}>{name}</option>))}
          </select>
        </label>
        <label>
          Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="completed-desc">Most levels completed</option>
            <option value="completed-asc">Fewest levels completed</option>
            <option value="name">Name</option>
          </select>
        </label>
      </Card>

      {rows.length === 0 ? (
        <Card flat><p>{s.membersTracked === 0 ? (isOfficer ? 'No member has a pathway recorded yet. Members choose one on the My pathway tab, or import a report below.' : 'You have not chosen a pathway yet. Do that on the My pathway tab.') : 'No members match these filters.'}</p></Card>
      ) : (
        <>
          <div className="progress-table-wrap">
            <table className="progress-table">
              <thead>
                <tr><th scope="col">Member</th><th scope="col">Pathway</th>{[1, 2, 3, 4, 5].map((l) => (<th scope="col" key={l}>L{l}</th>))}<th scope="col">Status</th></tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.memberId}>
                    <th scope="row"><button type="button" className="progress-name" onClick={() => setOpen(m.memberId)}>{m.memberName}</button></th>
                    <td>{m.pathwayName ?? '—'}</td>
                    {m.levels.map((l) => (<td key={l.level}><LevelPill state={l.state} level={l.level} /></td>))}
                    <td>{m.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="progress-cards">
            {rows.map((m) => (
              <li key={m.memberId}>
                <button type="button" className="progress-card" onClick={() => setOpen(m.memberId)}>
                  <strong>{m.memberName}</strong>
                  <span>{m.pathwayName ?? 'No pathway yet'}</span>
                  <span className="progress-card-levels">{m.levels.map((l) => (<LevelPill key={l.level} state={l.state} level={l.level} />))}</span>
                  <span className="progress-card-status">{m.completedLevels} of 5 verified · {m.status}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {isOfficer && (
        <section className="progress-officer">
          <button type="button" className="progress-officer-toggle" aria-expanded={tools} onClick={() => setTools(!tools)}>
            Officer tools: import, review and corrections {s.pendingReview > 0 && <span className="officer-count">{s.pendingReview} to review</span>}
          </button>
          {tools && <OfficerTools onChanged={load} />}
        </section>
      )}

      <MemberProgressModal member={selected} canEdit={isOfficer} onClose={() => setOpen(null)} onChanged={load} />
      <span className="sr-only" aria-live="polite">{rows.length} members shown. {STATE_LABEL.COMPLETED} levels count only when verified.</span>
    </div>
  );
};
