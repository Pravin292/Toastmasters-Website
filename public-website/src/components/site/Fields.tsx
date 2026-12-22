import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

interface Base {
  label: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
}

function Wrap({ id, label, error, hint, optional, children }: Base & { id: string; children: ReactNode }) {
  return (
    <div className="field" data-invalid={error ? '' : undefined}>
      <label className="field__label" htmlFor={id}>
        {label}
        {optional && <span className="field__optional"> (optional)</span>}
      </label>
      {children}
      {hint && !error && <p className="field__hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field__error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  );
}

const describedBy = (id: string, error?: string, hint?: ReactNode) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function TextField({ label, error, hint, optional, ...rest }: Base & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint} optional={optional}>
      <input id={id} className="field__control" aria-invalid={!!error} aria-describedby={describedBy(id, error, hint)} required={!optional} {...rest} />
    </Wrap>
  );
}

export function TextArea({ label, error, hint, optional, ...rest }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint} optional={optional}>
      <textarea id={id} className="field__control field__control--area" aria-invalid={!!error} aria-describedby={describedBy(id, error, hint)} required={!optional} {...rest} />
    </Wrap>
  );
}

export function SelectField({ label, error, hint, optional, children, ...rest }: Base & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint} optional={optional}>
      <select id={id} className="field__control field__control--select" aria-invalid={!!error} aria-describedby={describedBy(id, error, hint)} required={!optional} {...rest}>
        {children}
      </select>
    </Wrap>
  );
}

export function Checkbox({ label, error, ...rest }: { label: ReactNode; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className="check" data-invalid={error ? '' : undefined}>
      <input id={id} type="checkbox" className="check__box" aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
      <label htmlFor={id} className="check__label">{label}</label>
      {error && <p className="field__error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  );
}

/** A field bots fill in and people never see. Submissions with it filled are quietly discarded by the API. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="honeypot" aria-hidden="true">
      <label>
        Website
        <input type="text" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}
