import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Checkbox, Honeypot, SelectField, TextArea, TextField } from '../components/site/Fields';
import { api, ApiError } from '../lib/api';

const YEARS = ['First year', 'Second year', 'Third year', 'Fourth year', 'Fifth year', 'Postgraduate', 'Staff or faculty', 'Other'];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE = /^[+0-9 ()-]{7,20}$/;

type Values = { fullName: string; email: string; phone: string; department: string; yearOfStudy: string; preferredDate: string; interest: string; consent: boolean; website: string };
const EMPTY: Values = { fullName: '', email: '', phone: '', department: '', yearOfStudy: '', preferredDate: '', interest: '', consent: false, website: '' };

/** Checked here for quick feedback; the API checks everything again and is the authority. */
function check(v: Values) {
  const e: Partial<Record<keyof Values, string>> = {};
  if (!v.fullName.trim()) e.fullName = 'Enter your full name.';
  if (!EMAIL.test(v.email.trim())) e.email = 'Enter a valid email address, like name@example.com.';
  if (!PHONE.test(v.phone.trim())) e.phone = 'Enter a phone number with 7 to 20 digits.';
  if (!v.department.trim()) e.department = 'Enter your department.';
  if (!v.yearOfStudy) e.yearOfStudy = 'Choose your year of study.';
  if (v.preferredDate && v.preferredDate < new Date().toISOString().slice(0, 10)) e.preferredDate = 'Choose today or a later date.';
  if (!v.consent) e.consent = 'Please agree so the club can contact you.';
  return e;
}

export function GuestForm({ preferredDate = '' }: { preferredDate?: string }) {
  const [v, setV] = useState<Values>({ ...EMPTY, preferredDate });
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [problem, setProblem] = useState('');
  const [message, setMessage] = useState('');
  const set = <K extends keyof Values>(k: K, value: Values[K]) => {
    setV((x) => ({ ...x, [k]: value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state === 'sending') return;
    const found = check(v);
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length) {
      (e.currentTarget.elements.namedItem(Object.keys(found)[0]) as HTMLElement | null)?.focus();
      return;
    }
    setState('sending');
    try {
      const r = await api.post('/public/guest-registrations', {
        ...v,
        fullName: v.fullName.trim(),
        email: v.email.trim(),
        phone: v.phone.trim(),
        department: v.department.trim(),
        preferredDate: v.preferredDate || null,
        interest: v.interest.trim() || null,
      });
      setMessage(r.message);
      setState('done');
    } catch (err) {
      const a = err instanceof ApiError ? err : new ApiError(0, 'Something went wrong.');
      setErrors(a.fields as Partial<Record<keyof Values, string>>);
      setProblem(a.status === 400 ? 'Some details need another look.' : a.message);
      setState('idle');
    }
  };

  if (state === 'done') {
    return (
      <div className="form__done" role="status" tabIndex={-1} ref={(el) => el?.focus()}>
        <CheckCircle2 size={28} strokeWidth={1.5} aria-hidden="true" />
        <p className="form__done-title">Registered.</p>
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
      <div className="form__row">
        <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" value={v.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} hint="Include the country code if outside India." maxLength={20} />
        <TextField label="Department" name="department" value={v.department} onChange={(e) => set('department', e.target.value)} error={errors.department} maxLength={150} />
      </div>
      <div className="form__row">
        <SelectField label="Year of study" name="yearOfStudy" value={v.yearOfStudy} onChange={(e) => set('yearOfStudy', e.target.value)} error={errors.yearOfStudy}>
          <option value="">Choose one</option>
          {YEARS.map((y) => <option key={y}>{y}</option>)}
        </SelectField>
        <TextField label="Preferred meeting date" name="preferredDate" type="date" optional min={new Date().toISOString().slice(0, 10)} value={v.preferredDate} onChange={(e) => set('preferredDate', e.target.value)} error={errors.preferredDate} />
      </div>
      <TextArea label="What interests you about Toastmasters?" name="interest" optional value={v.interest} onChange={(e) => set('interest', e.target.value)} maxLength={1500} />
      <Checkbox
        name="consent"
        checked={v.consent}
        onChange={(e) => set('consent', e.target.checked)}
        error={errors.consent}
        label="I agree that Rathinam Toastmasters Club may store these details and contact me about attending a meeting. They are seen only by the club’s officers and are not shared."
      />
      <Honeypot value={v.website} onChange={(x) => set('website', x)} />
      {problem && <p className="form__status" data-kind="error" role="alert">{problem}</p>}
      <div>
        <Button type="submit" size="lg" disabled={state === 'sending'}>{state === 'sending' ? 'Registering…' : 'Register as a Guest'}</Button>
      </div>
    </form>
  );
}
