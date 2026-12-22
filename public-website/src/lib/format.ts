/** Dates and times are shown in the club's own time zone, whatever the visitor's device says. */
const ZONE = 'Asia/Kolkata';

export const formatDate = (iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) => {
  if (!iso) return '';
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00+05:30`) : new Date(iso);
  return new Intl.DateTimeFormat('en-IN', { timeZone: ZONE, ...opts }).format(d);
};

export const formatTime = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat('en-IN', { timeZone: ZONE, hour: 'numeric', minute: '2-digit' }).format(new Date(iso)).replace(' ', ' ') : '';

export const formatWeekday = (iso: string) => formatDate(iso, { weekday: 'long' });

/** Splits officer-entered text into paragraphs on blank lines. */
export const paragraphs = (text: string | null | undefined) => (text ? text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) : []);
