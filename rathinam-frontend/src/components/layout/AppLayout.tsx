import React, { Suspense, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { GlobalNavbar } from './GlobalNavbar';
import { startSmoothScroll, stopSmoothScroll, scrollToTop } from '../../motion/motion';
import { useReveal } from '../../motion/useReveal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import '../../styles/stage.css';

/**
 * The signed-in shell, mounted once by the router: navbar, smooth scrolling and page transitions persist while
 * pages change, so nothing is torn down and rebuilt on each navigation.
 */
export const Shell: React.FC = () => {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.body.classList.add('stage');
    startSmoothScroll();
    return () => {
      document.body.classList.remove('stage');
      stopSmoothScroll();
    };
  }, []);

  useEffect(() => {
    scrollToTop();
  }, [pathname]);

  useReveal(mainRef as React.RefObject<HTMLElement>, pathname);

  return (
    <div className="stage-shell">
      <GlobalNavbar />
      <main id="main-content" ref={mainRef} className="stage-main">
        <Suspense fallback={<LoadingSpinner />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
};

interface AppLayoutProps {
  children: React.ReactNode;
  /** Kept for existing pages; the shell supplies the chrome. */
  title?: string;
  fluid?: boolean;
}

/** What each page wraps its content in. The shell already supplies the chrome, so this only passes content through. */
export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => <>{children}</>;
