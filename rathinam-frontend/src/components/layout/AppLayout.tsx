import React, { useEffect } from 'react';
import { GlobalNavbar } from './GlobalNavbar';
import '../../styles/stage.css';

interface AppLayoutProps {
  children: React.ReactNode;
  title?: string;
  fluid?: boolean;
}

/** The signed-in shell. It switches the "stage" theme on for the whole document while it is on screen. */
export const AppLayout: React.FC<AppLayoutProps> = ({ children, fluid = false }) => {
  useEffect(() => {
    document.body.classList.add('stage');
    return () => document.body.classList.remove('stage');
  }, []);

  return (
    <div className="stage-shell">
      <GlobalNavbar />
      <main className="stage-main" style={fluid ? { maxWidth: '100%', padding: 0 } : undefined}>
        {children}
      </main>
    </div>
  );
};
