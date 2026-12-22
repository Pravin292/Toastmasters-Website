import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { siteApi, SiteSetting } from '../../api/siteApi';
import { Button } from '../common/Button';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { ErrorMessage } from '../common/ErrorMessage';
import { Notice, errorText, fmtDate } from './shared';

/**
 * Contact details, social links, the meeting schedule, club facts and page copy. A value reaches the public website
 * only when it is marked "verified": until then the site says the detail is being confirmed (or uses draft copy).
 */
export const SettingsPanel: React.FC = () => {
  const [settings, setSettings] = useState<SiteSetting[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { siteApi.settings().then(setSettings).catch((e) => setError(errorText(e))); }, []);
  const groups = useMemo(() => {
    const m = new Map<string, SiteSetting[]>();
    settings?.forEach((s) => m.set(s.group, [...(m.get(s.group) ?? []), s]));
    return [...m.entries()];
  }, [settings]);

  if (error) return <ErrorMessage message={error} />;
  if (!settings) return <LoadingSpinner />;
  return (
    <div className="ws-stack">
      <p className="ws-help">Enter only information the club has confirmed. Tick “Verified” to show a value on the public website; untick it to hide it again without deleting it.</p>
      {groups.map(([group, items]) => (
        <section key={group} className="admin-card" aria-label={group}>
          <div className="admin-card-head"><h2>{group}</h2></div>
          <div className="ws-settings">
            {items.map((s) => (
              <SettingRow key={s.key} setting={s} onSaved={(n) => setSettings((all) => all?.map((x) => (x.key === n.key ? n : x)) ?? null)} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

const SettingRow: React.FC<{ setting: SiteSetting; onSaved: (s: SiteSetting) => void }> = ({ setting, onSaved }) => {
  const [value, setValue] = useState(setting.value ?? '');
  const [verified, setVerified] = useState(setting.verified);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const dirty = value !== (setting.value ?? '') || verified !== setting.verified;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const saved = await siteApi.saveSetting(setting.key, value.trim() || null, verified);
      onSaved(saved);
      setVerified(saved.verified);
      setMsg({ kind: 'ok', text: saved.verified ? 'Saved and shown on the website.' : saved.value ? 'Saved. Hidden until verified.' : 'Cleared.' });
    } catch (err) {
      setMsg({ kind: 'error', text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const id = `set-${setting.key.replace(/\W/g, '-')}`;
  return (
    <form className="ws-setting" onSubmit={save}>
      <div className="ws-setting-head">
        <label htmlFor={id} className="ws-label">{setting.label}</label>
        <span className={`ws-badge ${setting.verified ? 'ws-badge-on' : ''}`}>{setting.verified ? 'On the website' : setting.value ? 'Awaiting verification' : 'Not set'}</span>
      </div>
      <Field id={id} setting={setting} value={value} onChange={setValue} />
      <p className="ws-help">{setting.help}{setting.updatedAt ? ` Last changed ${fmtDate(setting.updatedAt, true)}${setting.updatedBy ? ` by ${setting.updatedBy}` : ''}.` : ''}</p>
      <div className="ws-setting-actions">
        <label className="ws-check"><input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} disabled={!value.trim()} /> Verified</label>
        <Button type="submit" variant={dirty ? 'gold' : 'secondary'} disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save'}</Button>
      </div>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
    </form>
  );
};

const Field: React.FC<{ id: string; setting: SiteSetting; value: string; onChange: (v: string) => void }> = ({ id, setting, value, onChange }) => {
  const k = setting.kind;
  const cls = 'ws-input';
  if (k === 'LONG_TEXT') return <textarea id={id} className={cls} rows={4} maxLength={6000} value={value} onChange={(e) => onChange(e.target.value)} />;
  if (k === 'BOOLEAN') return (
    <select id={id} className={cls} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Not set</option><option value="true">Yes</option><option value="false">No</option>
    </select>
  );
  if (k === 'FAQ') return <FaqEditor id={id} value={value} onChange={onChange} />;
  const type = k === 'EMAIL' ? 'email' : k === 'PHONE' ? 'tel' : k === 'URL' ? 'url' : k === 'DATE' ? 'date' : 'text';
  return <input id={id} className={cls} type={type} maxLength={300} value={value} onChange={(e) => onChange(e.target.value)} placeholder={k === 'URL' ? 'https://' : undefined} />;
};

/** Questions and answers, edited as a list and stored as JSON. */
const FaqEditor: React.FC<{ id: string; value: string; onChange: (v: string) => void }> = ({ id, value, onChange }) => {
  const parse = (): { q: string; a: string }[] => { try { const l = JSON.parse(value); return Array.isArray(l) ? l : []; } catch { return []; } };
  const items = parse();
  const set = (next: { q: string; a: string }[]) => onChange(next.length ? JSON.stringify(next) : '');
  return (
    <div id={id} className="ws-faq">
      {items.length === 0 && <p className="ws-help">No questions yet. The website shows its standard questions until you add your own.</p>}
      {items.map((f, i) => (
        <div key={i} className="ws-faq-item">
          <input className="ws-input" aria-label={`Question ${i + 1}`} placeholder="Question" value={f.q} onChange={(e) => set(items.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} />
          <textarea className="ws-input" aria-label={`Answer ${i + 1}`} placeholder="Answer" rows={2} value={f.a} onChange={(e) => set(items.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} />
          <button type="button" className="ws-icon-btn" onClick={() => set(items.filter((_, j) => j !== i))} aria-label={`Remove question ${i + 1}`}><Trash2 size={16} /></button>
        </div>
      ))}
      <button type="button" className="ws-inline" onClick={() => set([...items, { q: '', a: '' }])}><Plus size={14} /> Add a question</button>
    </div>
  );
};
