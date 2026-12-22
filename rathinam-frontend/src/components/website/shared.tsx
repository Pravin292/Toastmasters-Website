import React from 'react';

/** A short result line after an action: green when it worked, red when it did not, amber for something to set up. */
export const Notice: React.FC<{ kind: 'ok' | 'error' | 'warn'; children: React.ReactNode }> = ({ kind, children }) => (
  <p className={`ws-notice ws-notice-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</p>
);

/** Public or hidden, at a glance. */
export const PublicBadge: React.FC<{ on: boolean }> = ({ on }) => (
  <span className={`ws-badge ${on ? 'ws-badge-on' : ''}`}>{on ? 'On the website' : 'Hidden'}</span>
);

export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');

export const fmtDate = (iso: string | null | undefined, withTime = false) => {
  if (!iso) return '';
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00+05:30`) : new Date(iso);
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}) }).format(d);
};

/** The public website's address, for "view on website" links. */
export const PUBLIC_SITE = (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined) || 'http://127.0.0.1:5180';
