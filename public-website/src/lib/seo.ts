import { useEffect } from 'react';

const SITE = 'Rathinam Toastmasters Club';
const DEFAULT_DESCRIPTION =
  'Rathinam Toastmasters Club, a Toastmasters International club at Rathinam Technical Campus, Eachanari, Coimbatore, where students build confidence in public speaking and leadership.';

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

/** Page title, description, canonical URL and Open Graph tags for the current page. */
export function usePageMeta(title: string | null, description: string = DEFAULT_DESCRIPTION, image?: string | null) {
  useEffect(() => {
    const full = title ? `${title} | ${SITE}` : `${SITE} | Coimbatore`;
    document.title = full;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', full);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:url', window.location.origin + window.location.pathname);
    setMeta('property', 'og:image', image ? new URL(image, window.location.origin).href : `${window.location.origin}/og-image.jpg`);
    setMeta('name', 'twitter:card', 'summary_large_image');
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = window.location.origin + window.location.pathname;
  }, [title, description, image]);
}
