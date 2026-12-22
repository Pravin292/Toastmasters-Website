import { createContext, useContext, type ReactNode } from 'react';
import { useApi } from './useApi';

/**
 * The club's verified website settings (contact details, schedule, social links, approved copy ...), edited by
 * officers in the dashboard. Only verified values reach the public website; a missing key means "not confirmed yet",
 * and the pages then say so or fall back to approved-in-principle draft copy (src/content/copy.ts), never to invented facts.
 */
type Values = Record<string, string>;
const SettingsContext = createContext<{ values: Values; ready: boolean }>({ values: {}, ready: false });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const state = useApi<{ values: Values }>('/public/settings');
  const value = state.status === 'ready' ? { values: state.data.values ?? {}, ready: true } : { values: {}, ready: state.status === 'error' };
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  return useContext(SettingsContext);
}

/** A verified setting, or undefined. */
export function useSetting(key: string): string | undefined {
  const v = useContext(SettingsContext).values[key];
  return v && v.trim() ? v : undefined;
}

export interface Faq { q: string; a: string }
export function parseFaq(raw: string | undefined): Faq[] | undefined {
  if (!raw) return undefined;
  try {
    const list = JSON.parse(raw) as Faq[];
    return Array.isArray(list) && list.length ? list.filter((f) => f.q && f.a) : undefined;
  } catch {
    return undefined;
  }
}

export const SOCIAL_KEYS = [
  { key: 'social.instagram', label: 'Instagram' },
  { key: 'social.linkedin', label: 'LinkedIn' },
  { key: 'social.youtube', label: 'YouTube' },
] as const;

/** Verified social links only, in a fixed order. */
export function useSocialLinks() {
  const { values } = useSettings();
  const links: { label: string; url: string }[] = SOCIAL_KEYS.filter((s) => values[s.key]).map((s) => ({ label: s.label, url: values[s.key] }));
  if (values['social.other_url'] && values['social.other_label']) links.push({ label: values['social.other_label'], url: values['social.other_url'] });
  return links;
}
