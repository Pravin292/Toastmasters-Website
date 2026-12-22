import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { DASHBOARD_URL, SECTIONS } from '../../lib/site';
import { SectionLink, scrollToSection, useActiveSection } from '../../lib/sections';
import { ease } from '../../motion/tokens';
import { useReducedMotion } from '../../motion/useReducedMotion';
import './SiteNav.css';

function Wordmark() {
  return (
    <Link
      to="/"
      className="nav-wordmark"
      aria-label="Rathinam Toastmasters, home"
      onClick={(e) => {
        if (window.location.pathname === '/') {
          e.preventDefault();
          scrollToSection('home');
        }
      }}
    >
      <img src="/assets/brand/toastmasters-logo.png" alt="" width="30" height="26" />
      <span className="nav-wordmark__name">Rathinam Toastmasters</span>
    </Link>
  );
}

/**
 * Fixed navigation. Transparent over the entry, then an ivory bar with a hairline once the page starts.
 * Below 64rem the links move into a full-screen menu.
 */
export function SiteNav() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const location = useLocation();
  const menuButton = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const active = useActiveSection(location.pathname === '/');

  useEffect(() => {
    const onScroll = () => {
      setSolid(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (!open) return;
    const first = sheet.current?.querySelector<HTMLElement>('a, button');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuButton.current?.focus();
      }
      if (e.key === 'Tab' && sheet.current) {
        const items = Array.from(sheet.current.querySelectorAll<HTMLElement>('a, button'));
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === items[0]) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          items[0].focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="site-nav" data-solid={solid || undefined}>
      <nav className="site-nav__bar container" aria-label="Main">
        <Wordmark />
        <ul role="list" className="site-nav__links">
          {SECTIONS.map((l) => (
            <li key={l.id}>
              <SectionLink to={l.id} className={`site-nav__link${active === l.id ? ' active' : ''}`} aria-current={active === l.id ? 'location' : undefined}>
                {l.label}
              </SectionLink>
            </li>
          ))}
        </ul>
        <div className="site-nav__actions">
          {/* Opens the club's own dashboard (rathinam-frontend) in the same tab, at VITE_DASHBOARD_URL. */}
          <a href={DASHBOARD_URL} className="btn btn--sm site-nav__cta">Join Our Next Meeting</a>
          <button
            ref={menuButton}
            type="button"
            className="site-nav__menu-btn"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={20} strokeWidth={1.6} /> : <Menu size={20} strokeWidth={1.6} />}
            <span>{open ? 'Close' : 'Menu'}</span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={sheet}
            id="site-menu"
            className="site-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -8 }}
            transition={{ duration: reduced ? 0.01 : 0.32, ease: ease.settle }}
          >
            <ul role="list" className="site-menu__links container">
              {SECTIONS.map((l, i) => (
                <motion.li
                  key={l.id}
                  initial={reduced ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: ease.settle, delay: reduced ? 0 : 0.04 * i + 0.06 }}
                >
                  <SectionLink to={l.id} className={`site-menu__link${active === l.id ? ' active' : ''}`} aria-current={active === l.id ? 'location' : undefined} onNavigate={() => setOpen(false)}>
                    {l.label}
                  </SectionLink>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
