import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Honeypot, SelectField, TextArea, TextField } from '../components/site/Fields';
import { api, ApiError } from '../lib/api';

const SUBJECTS = [
  { id: 'GENERAL', label: 'General enquiry' },
  { id: 'MEMBERSHIP', label: 'Membership' },
  { id: 'MEETING_INFO', label: 'Meeting information' },
  { id: 'COLLABORATION', label: 'Event collaboration' },
  { id: 'OTHER', label: 'Other' },
];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
type Values = { fullName: string; email: string; subject: string; message: string; website: string };

export function ContactForm() {
  const [v, setV] = useState<Values>({ fullName: '', email: '', subject: '', message: '', website: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [problem, setProblem] = useState('');
  const [message, setMessage] = useState('');
  const set = (k: keyof Values, value: string) => {
    setV((x) => ({ ...x, [k]: value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state === 'sending') return;
    const found: typeof errors = {};
    if (!v.fullName.trim()) found.fullName = 'Enter your full name.';
    if (!EMAIL.test(v.email.trim())) found.email = 'Enter a valid email address, like name@example.com.';
    if (!v.subject) found.subject = 'Choose what your message is about.';
    if (v.message.trim().length < 10) found.message = 'Write at least 10 characters so we can help.';
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length) {
      (e.currentTarget.elements.namedItem(Object.keys(found)[0]) as HTMLElement | null)?.focus();
      return;
    }
    setState('sending');
    try {
      const r = await api.post('/public/contact-enquiries', { ...v, fullName: v.fullName.trim(), email: v.email.trim(), message: v.message.trim() });
      setMessage(r.message);
      setState('done');
    } catch (err) {
      const a = err instanceof ApiError ? err : new ApiError(0, 'Something went wrong.');
      setErrors(a.fields as typeof errors);
      setProblem(a.status === 400 ? 'Some details need another look.' : a.message);
      setState('idle');
    }
  };

  if (state === 'done') {
    return (
      <div className="form__done" role="status" tabIndex={-1} ref={(el) => el?.focus()}>
        <CheckCircle2 size={28} strokeWidth={1.5} aria-hidden="true" />
        <p className="form__done-title">Message sent.</p>
        <p>{message}</p>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="form__row">
        <TextField label="Full name" name="fullName" autoComplete="name" value={v.fullName} onChange={(e) => set('fullName', e.target.value)} error={errors.fullName} maxLength={150} />
        <TextField label="Email address" name="email" type="email" autoComplete="email" value={v.email} onChange={(e) => set('email', e.target.value)} error={errors.email} maxLength={255} />
      </div>
      <SelectField label="Subject" name="subject" value={v.subject} onChange={(e) => set('subject', e.target.value)} error={errors.subject}>
        <option value="">Choose one</option>
        {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
      </SelectField>
      <TextArea label="Message" name="message" value={v.message} onChange={(e) => set('message', e.target.value)} error={errors.message} maxLength={3000} />
      <p className="field__hint">Your message is stored securely and read only by the club’s officers.</p>
      <Honeypot value={v.website} onChange={(x) => set('website', x)} />
      {problem && <p className="form__status" data-kind="error" role="alert">{problem}</p>}
      <div>
        <Button type="submit" size="lg" className="btn--light" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send Message'}</Button>
      </div>
    </form>
  );
}
