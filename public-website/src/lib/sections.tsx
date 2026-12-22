import { useEffect, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SECTIONS, type SectionId } from './site';

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scrolls to a section of the one-page site (smoothly, unless the visitor prefers reduced motion). */
export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', `/#${id}`);
  return true;
}

/**
 * A link to a section. On the one-page site it scrolls there; from another page (a meeting, an album, login) it goes
 * back to the site at that section. It is a real link (/#about), so it also works without script and in a new tab.
 */
export function SectionLink({ to, children, onNavigate, ...rest }: { to: SectionId; children: ReactNode; onNavigate?: () => void } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <a
      href={`/#${to}`}
      {...rest}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        const go = () => {
          if (pathname === '/' && scrollToSection(to)) return;
          navigate({ pathname: '/', hash: `#${to}` });
        };
        if (onNavigate) {
          // Let the mobile menu close (and release the page's scroll lock) before scrolling.
          onNavigate();
          window.setTimeout(go, 60);
        } else go();
      }}
    >
      {children}
    </a>
  );
}

/** Which section is in view, for the navigation's active state (the one crossing the middle of the screen). */
export function useActiveSection(enabled: boolean): SectionId | null {
  const [active, setActive] = useState<SectionId | null>(null);
  useEffect(() => {
    if (!enabled) {
      setActive(null);
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.4;
      let current: SectionId | null = null;
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) current = s.id;
      }
      setActive(current);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // Sections fill in as their data arrives, so check again shortly after.
    const t = window.setTimeout(update, 1200);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [enabled]);
  return active;
}
