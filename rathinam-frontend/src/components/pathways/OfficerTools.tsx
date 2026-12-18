import React, { useCallback, useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { ErrorMessage } from '../common/ErrorMessage';
import { progressApi } from '../../api/progressApi';
import { ImportBatch, ImportResult, ReviewItem } from '../../types';

/** Officer-only: import a report, review flagged records, see what was imported before. */
export const OfficerTools: React.FC<{ onChanged: () => void }> = ({ onChanged }) => {
  const [review, setReview] = useState<ReviewItem[]>([]);
  const [history, setHistory] = useState<ImportBatch[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [official, setOfficial] = useState(true);
  const [source, setSource] = useState('Toastmasters Club Central report');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [r, h] = await Promise.all([progressApi.review(), progressApi.imports()]);
      setReview(r);
      setHistory(h);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the review list.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await load();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not work.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="officer-tools">
      {error && <ErrorMessage message={error} />}

      <Card flat>
        <h3>Import a report</h3>
        <p className="officer-hint">
          Export the education or Pathways report for the club from Toastmasters Club Central, then upload the CSV here. It needs columns for the
          member (name or email), the pathway, the level and, ideally, the completion date. Rows that match nobody in the club are listed, never guessed.
        </p>
        <div className="gallery-form">
          <label className="gallery-drop">
            <Upload size={24} aria-hidden="true" />
            <span>{file ? file.name : 'Choose a CSV file'}</span>
            <input type="file" accept=".csv,text/csv" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); }} aria-label="Report CSV file" />
          </label>
          <label>Source name<input value={source} onChange={(e) => setSource(e.target.value)} maxLength={100} /></label>
          <label className="officer-check">
            <input type="checkbox" checked={official} onChange={(e) => setOfficial(e.target.checked)} />
            This is the official Toastmasters report (levels will be marked verified). Untick it for anything else, and levels stay "Not verified" until you confirm them.
          </label>
          <div className="gallery-form-actions">
            <Button variant="gold" disabled={!file || busy} onClick={() => file && run(async () => setResult(await progressApi.importCsv(file, official, source)))}>
              {busy ? 'Importing…' : 'Import'}
            </Button>
          </div>
        </div>
        {result && (
          <div role="status" className="officer-result">
            <strong>{result.rowsRead} rows read:</strong> {result.created} added, {result.unchanged} already held, {result.forReview} flagged for review, {result.unmatched.length} not matched.
            {result.unmatched.length > 0 && (
              <ul>
                {result.unmatched.slice(0, 20).map((u) => (
                  <li key={u.line}>Line {u.line}: {u.name || u.email || '(blank)'}: {u.reason}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Card>

      <Card flat>
        <h3>Waiting for your review {review.length > 0 && <span className="officer-count">{review.length}</span>}</h3>
        {review.length === 0 ? (
          <p className="officer-hint">Nothing to review. Conflicting or unverified records will appear here.</p>
        ) : (
          <ul className="review-list">
            {review.map((r) => (
              <li key={r.recordId}>
                <div>
                  <strong>{r.memberName}</strong>: {r.pathwayName}, level {r.level}
                  {r.completedOn && ` (${r.completedOn})`}
                  <span className="officer-hint">{r.status === 'NEEDS_REVIEW' ? 'Needs review' : 'Not verified'} · {r.source}{r.sourceRef ? ` · ${r.sourceRef}` : ''}{r.note ? ` · ${r.note}` : ''}</span>
                </div>
                <div className="gallery-form-actions">
                  <Button variant="secondary" disabled={busy} onClick={() => run(() => progressApi.confirm(r.recordId))}>Confirm as verified</Button>
                  <Button variant="secondary" disabled={busy} onClick={() => run(() => progressApi.deleteRecord(r.recordId))}>Remove</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card flat>
        <h3>Import history</h3>
        {history.length === 0 ? (
          <p className="officer-hint">No imports yet.</p>
        ) : (
          <ul className="review-list">
            {history.map((b) => (
              <li key={b.id}>
                <div>
                  <strong>{b.sourceName}</strong> {b.fileName && `· ${b.fileName}`}
                  <span className="officer-hint">{new Date(b.at).toLocaleString()} · {b.rowsRead} rows · {b.created} added · {b.forReview} for review · {b.unmatched} not matched</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};
