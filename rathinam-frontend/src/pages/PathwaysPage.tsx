import React, { useCallback, useEffect, useState } from 'react';
import { Check, Compass, Flag, Sparkles } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { useAuth } from '../context/AuthContext';
import { pathwayApi } from '../api/pathwayApi';
import { PathwayCatalog, PathwayEnrollment, PathwayInfo } from '../types';
import { ProgressDashboard } from '../components/pathways/ProgressDashboard';
import '../styles/PathwaysPage.css';
import '../styles/GalleryPage.css';
import '../styles/ProgressDashboard.css';

const TONES = ['blue', 'maroon', 'sky', 'yellow'] as const;

/** The Toastmasters Pathways: pick a learning path and move up its five levels. */
export const PathwaysPage: React.FC = () => {
  const { user } = useAuth();
  const memberId = user?.memberId;

  const [catalog, setCatalog] = useState<PathwayCatalog | null>(null);
  const [mine, setMine] = useState<PathwayEnrollment | null>(null);
  const [everyone, setEveryone] = useState<PathwayEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [switchTo, setSwitchTo] = useState<PathwayInfo | null>(null);
  const [tab, setTab] = useState<'mine' | 'club'>('mine');

  const load = useCallback(async () => {
    try {
      const [cat, all, me] = await Promise.all([
        pathwayApi.catalog(),
        pathwayApi.enrollments().catch(() => [] as PathwayEnrollment[]),
        memberId ? pathwayApi.mine(memberId).catch(() => null) : Promise.resolve(null),
      ]);
      setCatalog(cat);
      setEveryone(all);
      setMine(me);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the pathways.');
    } finally {
      setLoading(false);
    }
  }, [memberId]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(success);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const choose = (p: PathwayInfo) => {
    if (!memberId) return;
    if (mine && mine.pathwayCode !== p.code && !mine.completed) {
      setSwitchTo(p); // switching restarts at level 1, so ask first
      return;
    }
    run(() => pathwayApi.choose(memberId, p.code), `You are now following ${p.name}.`);
  };

  if (loading) {
    return (
      <AppLayout title="Pathways">
        <LoadingSpinner />
      </AppLayout>
    );
  }

  const levels = catalog?.levels ?? [];
  const countOn = (code: string) => everyone.filter((e) => e.pathwayCode === code).length;

  return (
    <AppLayout title="Pathways">
      <div className="pathways-page">
        <header className="pathways-head">
          <span className="excom-kicker">Toastmasters Pathways</span>
          <h1>{tab === 'mine' ? 'Your learning path' : 'Club progress'}</h1>
          <p>{tab === 'mine' ? 'Choose a pathway, then work through its five levels at your own pace. Your officers can see your progress.' : 'Each member\u2019s Pathways progress. Only levels that have been verified count as completed.'}</p>
        </header>

        <div className="pathways-tabs" role="tablist" aria-label="Pathways views">
          <button type="button" role="tab" aria-selected={tab === 'mine'} onClick={() => setTab('mine')}>My pathway</button>
          <button type="button" role="tab" aria-selected={tab === 'club'} onClick={() => setTab('club')}>Club progress</button>
        </div>

        {tab === 'club' && <ProgressDashboard />}

        {tab === 'mine' && error && <ErrorMessage message={error} />}
        {tab === 'mine' && notice && (
          <div role="status" className="pathways-notice">
            {notice}
          </div>
        )}

        {tab === 'mine' && (
        <>
        {!memberId ? (
          <Card>
            <p>Your account has no member profile yet, so there is no pathway to follow. Ask a club officer to link one.</p>
          </Card>
        ) : (
          <section className="pathway-mine" aria-label="My pathway">
            <div className="pathway-mine-top">
              <div>
                <span className="pathway-mine-label">My pathway</span>
                <h2>{mine ? mine.pathwayName : 'Not started yet'}</h2>
                <p>
                  {mine
                    ? mine.completed
                      ? 'Pathway complete. Well done! You can start another one below.'
                      : `Level ${mine.currentLevel} of ${levels.length}: ${mine.levelName}`
                    : 'Pick a pathway from the list below to begin.'}
                </p>
              </div>
              {mine && !mine.completed && (
                <div className="pathway-mine-actions">
                  <Button variant="gold" disabled={busy} onClick={() => run(() => pathwayApi.advance(memberId), mine.currentLevel >= levels.length ? 'Pathway completed!' : `Level ${mine.currentLevel} complete.`)}>
                    <Check size={16} /> {mine.currentLevel >= levels.length ? 'Complete the pathway' : `Complete level ${mine.currentLevel}`}
                  </Button>
                  <Button variant="secondary" disabled={busy} onClick={() => run(() => pathwayApi.leave(memberId), 'Pathway removed.')}>
                    Leave pathway
                  </Button>
                </div>
              )}
            </div>

            <ol className="pathway-steps" aria-label="Levels">
              {levels.map((name, i) => {
                const n = i + 1;
                const done = !!mine && (mine.completed || n < mine.currentLevel);
                const current = !!mine && !mine.completed && n === mine.currentLevel;
                return (
                  <li key={name} className={`pathway-step ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}`} style={{ ['--h' as string]: `${46 + n * 14}px` }}>
                    <span className="pathway-step-bar">{done ? <Check size={20} /> : <span>{n}</span>}</span>
                    <span className="pathway-step-name">{name}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        <h2 className="pathways-sub">
          <Compass size={22} aria-hidden="true" /> All pathways
        </h2>
        <div className="pathway-grid">
          {catalog?.pathways.map((p, i) => {
            const current = mine?.pathwayCode === p.code;
            return (
              <Card key={p.code} className={`pathway-card tone-${TONES[i % TONES.length]} ${current ? 'is-current' : ''}`}>
                <div className="pathway-card-top">
                  <span className="pathway-card-icon" aria-hidden="true">
                    {current ? <Flag size={20} /> : <Sparkles size={20} />}
                  </span>
                  <span className="pathway-card-count">{countOn(p.code)} on this path</span>
                </div>
                <h3>{p.name}</h3>
                <p>{p.summary}</p>
                <Button
                  variant={current ? 'secondary' : 'primary'}
                  disabled={busy || current || !memberId}
                  aria-label={current ? `${p.name} is your current pathway` : `Choose ${p.name}`}
                  onClick={() => choose(p)}
                >
                  {current ? 'Your pathway' : mine ? 'Switch to this' : 'Choose this pathway'}
                </Button>
              </Card>
            );
          })}
        </div>
        </>
        )}
      </div>

      <Modal isOpen={switchTo !== null} onClose={() => setSwitchTo(null)} title="Switch pathway?">
        <p style={{ marginBottom: 18 }}>
          Switching to <strong>{switchTo?.name}</strong> starts you again at level 1. Your progress on {mine?.pathwayName} will be cleared.
        </p>
        <div style={{ display: 'flex', gap: 12 }}>
          <Button
            variant="gold"
            onClick={() => {
              const target = switchTo;
              setSwitchTo(null);
              if (target && memberId) run(() => pathwayApi.choose(memberId, target.code), `You are now following ${target.name}.`);
            }}
          >
            Yes, switch
          </Button>
          <Button variant="secondary" onClick={() => setSwitchTo(null)}>
            Keep my pathway
          </Button>
        </div>
      </Modal>
    </AppLayout>
  );
};
