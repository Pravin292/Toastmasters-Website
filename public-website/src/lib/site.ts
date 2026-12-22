/**
 * The public website is one page. Each entry is a section on it (its element id) and a navigation link.
 * Member Login is kept apart from these sections (footer, Contact and /login).
 */
export const SECTIONS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About Us' },
  { id: 'leadership', label: 'Leadership Team' },
  { id: 'meetings', label: 'Meetings' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'join', label: 'Join Our Club' },
  { id: 'contact', label: 'Contact' },
] as const;
export type SectionId = (typeof SECTIONS)[number]['id'];

/** The club's dashboard (rathinam-frontend). "Join Our Next Meeting" and member login hand over to it. */
export const DASHBOARD_URL = (import.meta.env.VITE_DASHBOARD_URL as string | undefined) ?? 'http://localhost:5174';
