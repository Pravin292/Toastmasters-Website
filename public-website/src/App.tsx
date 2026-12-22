import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SiteNav } from './components/layout/SiteNav';
import { Footer } from './components/site/Footer';
import { SettingsProvider } from './lib/settings';
import { HomePage } from './pages/HomePage';
import { MeetingDetailPage } from './pages/meetings/MeetingDetailPage';
import { AlbumPage } from './pages/gallery/AlbumPage';
import { LoginPage } from './pages/login/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';

/** New page: start at the top, or at the section named in the address (#register). */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      // Sections above may still be filling in with data, so settle on the section a few times, unless the visitor
      // has started scrolling themselves.
      const id = hash.slice(1);
      let touched = false;
      const stop = () => (touched = true);
      const go = () => !touched && document.getElementById(id)?.scrollIntoView();
      window.addEventListener('wheel', stop, { passive: true, once: true });
      window.addEventListener('touchstart', stop, { passive: true, once: true });
      window.addEventListener('keydown', stop, { once: true });
      requestAnimationFrame(go);
      const timers = [400, 1000, 1800].map((ms) => window.setTimeout(go, ms));
      return () => {
        timers.forEach(window.clearTimeout);
        window.removeEventListener('wheel', stop);
        window.removeEventListener('touchstart', stop);
        window.removeEventListener('keydown', stop);
      };
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

const SECTION_REDIRECTS: [string, string][] = [
  ['/about', 'about'], ['/executive-council', 'leadership'], ['/council', 'leadership'], ['/committee', 'leadership'],
  ['/meetings', 'meetings'], ['/gallery', 'gallery'], ['/join-us', 'join'], ['/join', 'join'], ['/contact', 'contact'],
];

function Shell() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <ScrollManager />
      <SiteNav />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/meetings/:slug" element={<MeetingDetailPage />} />
        <Route path="/gallery/:slug" element={<AlbumPage />} />
        <Route path="/login" element={<LoginPage />} />
        {/* The public sections live on the one page; earlier page addresses lead to their section. */}
        {SECTION_REDIRECTS.map(([from, to]) => (
          <Route key={from} path={from} element={<Navigate to={{ pathname: '/', hash: `#${to}` }} replace />} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Footer />
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <Shell />
      </SettingsProvider>
    </BrowserRouter>
  );
}
