import React, { useEffect, useState } from 'react';
import { siteApi, ContactEnquiry, EmailDelivery, EmailSettings, EnquiryQuery, EnquiryStatus, GuestRegistration, Page } from '../../api/siteApi';
import { Button } from '../common/Button';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { ErrorMessage } from '../common/ErrorMessage';
import { Notice, errorText, fmtDate } from './shared';

const STATUSES: { id: EnquiryStatus; label: string }[] = [
  { id: 'PENDING', label: 'Pending' },
  { id: 'CONTACTED', label: 'Contacted' },
  { id: 'RESOLVED', label: 'Resolved' },
];
const SUBJECTS: Record<string, string> = { GENERAL: 'General enquiry', MEMBERSHIP: 'Membership', MEETING_INFO: 'Meeting information', COLLABORATION: 'Event collaboration', OTHER: 'Other' };

type Kind = 'guests' | 'contacts';
type Row = GuestRegistration | ContactEnquiry;

/** Guest registrations or contact messages from the public website: private, for officers only. */
export const EnquiriesPanel: React.FC<{ kind: Kind }> = ({ kind }) => {
  const [query, setQuery] = useState<EnquiryQuery>({ q: '', status: '', from: '', to: '', page: 0, size: 25 });
  const [text, setText] = useState('');
  const [data, setData] = useState<Page<Row> | null>(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [email, setEmail] = useState<EmailSettings | null>(null);

  useEffect(() => { siteApi.emailSettings().then(setEmail).catch(() => setEmail(null)); }, []);

  useEffect(() => {
    setData(null);
    setError('');
    (kind === 'guests' ? siteApi.guests(query) : siteApi.contacts(query)).then((p) => setData(p as Page<Row>)).catch((e) => setError(errorText(e)));
  }, [kind, query]);

  const update = async (row: Row, status: EnquiryStatus, notes: string) => {
    try {
      const saved = kind === 'guests' ? await siteApi.updateGuest(row.id, status, notes || null) : await siteApi.updateContact(row.id, status, notes || null);
      setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === saved.id ? saved : x)) } : d));
      setOk('Saved.');
    } catch (e) { setError(errorText(e)); }
  };
  const resend = async (row: Row) => {
    setOk('');
    setError('');
    try {
      const saved = kind === 'guests' ? await siteApi.resendGuestEmail(row.id) : await siteApi.resendContactEmail(row.id);
      setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === saved.id ? saved : x)) } : d));
      if (saved.delivery.status === 'SENT') setOk(`Email sent to ${email?.recipient ?? 'the club'}.`);
      else setError(`The email could not be sent: ${saved.delivery.lastError ?? 'unknown error'}`);
    } catch (e) { setError(errorText(e)); }
  };
  const exportCsv = async () => {
    try { await (kind === 'guests' ? siteApi.exportGuests(query) : siteApi.exportContacts(query)); } catch (e) { setError(errorText(e)); }
  };

  const title = kind === 'guests' ? 'Guest registrations' : 'Messages from the Contact page';
  return (
    <section className="admin-card" aria-labelledby={`ws-${kind}`}>
      <div className="admin-card-head">
        <h2 id={`ws-${kind}`}>{title} {data && <small>{data.total}</small>}</h2>
        <Button variant="secondary" onClick={exportCsv}>Export CSV</Button>
      </div>
      <form className="gallery-filters ws-filters" onSubmit={(e) => { e.preventDefault(); setQuery({ ...query, q: text, page: 0 }); }}>
        <label>Search<input value={text} onChange={(e) => setText(e.target.value)} placeholder={kind === 'guests' ? 'Name, email or department' : 'Name, email or message'} /></label>
        <label>Status
          <select value={query.status} onChange={(e) => setQuery({ ...query, status: e.target.value as EnquiryStatus | '', page: 0 })}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <label>From<input type="date" value={query.from} onChange={(e) => setQuery({ ...query, from: e.target.value, page: 0 })} /></label>
        <label>To<input type="date" value={query.to} onChange={(e) => setQuery({ ...query, to: e.target.value, page: 0 })} /></label>
        <Button type="submit" variant="secondary">Search</Button>
      </form>
      {email && !email.configured && (
        <Notice kind="warn">Email notifications are not switched on yet, so new submissions are saved here but not emailed. Once the server's mail settings are added, waiting ones from the last 7 days are sent automatically.</Notice>
      )}
      {email?.configured && <p className="ws-help">Each new one is also emailed to {email.recipient}.</p>}
      {error && <ErrorMessage message={error} />}
      {ok && <Notice kind="ok">{ok}</Notice>}
      {!data ? <LoadingSpinner /> : data.items.length === 0 ? (
        <p className="admin-empty">{query.q || query.status || query.from || query.to ? 'Nothing matches these filters.' : kind === 'guests' ? 'No guest registrations yet.' : 'No messages yet.'}</p>
      ) : (
        <ul className="ws-enquiries">
          {data.items.map((row) => (
            <EnquiryRow key={row.id} kind={kind} row={row} open={open === row.id} onToggle={() => setOpen(open === row.id ? null : row.id)} onSave={update}
              onResend={email?.configured ? resend : undefined} />
          ))}
        </ul>
      )}
      {data && (data.page > 0 || !data.last) && (
        <div className="gallery-form-actions ws-pager">
          <Button variant="secondary" disabled={data.page === 0} onClick={() => setQuery({ ...query, page: (query.page ?? 0) - 1 })}>Previous</Button>
          <span>Page {data.page + 1} of {Math.max(1, Math.ceil(data.total / data.size))}</span>
          <Button variant="secondary" disabled={data.last} onClick={() => setQuery({ ...query, page: (query.page ?? 0) + 1 })}>Next</Button>
        </div>
      )}
    </section>
  );
};

const DELIVERY: Record<EmailDelivery['status'], string> = { SENT: 'Emailed', PENDING: 'Email pending', FAILED: 'Email failed', SKIPPED: 'Before email' };

/** Where this submission's email to the club stands, in plain words for officers. */
const deliveryText = (d: EmailDelivery) => {
  if (d.status === 'SENT') return `Emailed${d.sentAt ? ` on ${fmtDate(d.sentAt, true)}` : ''}.`;
  if (d.status === 'SKIPPED') return 'Received before email notifications were switched on, so it was not emailed.';
  if (d.status === 'FAILED') return `Not emailed: all ${d.attempts} attempts failed. Last error: ${d.lastError ?? 'unknown'}.`;
  if (d.attempts === 0) return d.lastError ?? 'Waiting to be emailed.';
  return `Not emailed yet: attempt ${d.attempts} failed (${d.lastError ?? 'unknown error'}). It will be retried${d.nextAttemptAt ? ` after ${fmtDate(d.nextAttemptAt, true)}` : ''}.`;
};

const EnquiryRow: React.FC<{ kind: Kind; row: Row; open: boolean; onToggle: () => void; onSave: (r: Row, s: EnquiryStatus, n: string) => void; onResend?: (r: Row) => Promise<void> }> = ({ kind, row, open, onToggle, onSave, onResend }) => {
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<EnquiryStatus>(row.status);
  const [notes, setNotes] = useState(row.internalNotes ?? '');
  const g = kind === 'guests' ? (row as GuestRegistration) : null;
  const c = kind === 'contacts' ? (row as ContactEnquiry) : null;
  return (
    <li className="ws-enquiry" data-status={row.status}>
      <button type="button" className="ws-enquiry-head" aria-expanded={open} onClick={onToggle}>
        <span><strong>{row.fullName}</strong><small>{g ? `${g.department}, ${g.yearOfStudy}` : SUBJECTS[c!.subject]}</small></span>
        <span className="ws-enquiry-meta">
          {row.delivery && row.delivery.status !== 'SKIPPED' && <span className={`ws-mail ws-mail-${row.delivery.status.toLowerCase()}`}>{DELIVERY[row.delivery.status]}</span>}
          <span className={`ws-status ws-status-${row.status.toLowerCase()}`}>{STATUSES.find((s) => s.id === row.status)?.label}</span><small>{fmtDate(row.createdAt, true)}</small>
        </span>
      </button>
      {open && (
        <div className="ws-enquiry-body">
          <dl>
            <div><dt>Email</dt><dd><a href={`mailto:${row.email}`}>{row.email}</a></dd></div>
            {g && <div><dt>Phone</dt><dd><a href={`tel:${g.phone.replace(/[^+0-9]/g, '')}`}>{g.phone}</a></dd></div>}
            {g?.preferredDate && <div><dt>Preferred date</dt><dd>{fmtDate(g.preferredDate)}</dd></div>}
            {g?.interest && <div><dt>Interest</dt><dd>{g.interest}</dd></div>}
            {c && <div><dt>Message</dt><dd className="ws-pre">{c.message}</dd></div>}
            {row.delivery && <div><dt>Email to the club</dt><dd>{deliveryText(row.delivery)}</dd></div>}
          </dl>
          {onResend && row.delivery && row.delivery.status !== 'SENT' && (
            <div className="gallery-form-actions">
              <Button type="button" variant="secondary" disabled={sending} onClick={async () => { setSending(true); await onResend(row); setSending(false); }}>
                {sending ? 'Sending…' : row.delivery.status === 'SKIPPED' ? 'Email it now' : 'Resend email'}
              </Button>
            </div>
          )}
          <form className="gallery-form" onSubmit={(e) => { e.preventDefault(); onSave(row, status, notes); }}>
            <label>Status
              <select value={status} onChange={(e) => setStatus(e.target.value as EnquiryStatus)}>
                {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
            <label>Internal notes (only officers see these)<textarea rows={3} maxLength={4000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
            <div className="gallery-form-actions"><Button type="submit" variant="gold">Save</Button></div>
          </form>
        </div>
      )}
    </li>
  );
};
