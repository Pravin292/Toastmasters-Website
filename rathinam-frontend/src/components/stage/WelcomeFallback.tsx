import React, { useEffect, useRef, useState } from 'react';
import '../../styles/welcome.css';

/** The same opening for browsers that cannot draw WebGL: 3D lettering made with CSS transforms. */
const WelcomeFallback: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [leaving, setLeaving] = useState(false);
  const done = useRef(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    setLeaving(true);
    setTimeout(onDone, 800);
  };

  useEffect(() => {
    const t = setTimeout(finish, 6500);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`welcome3d welcome-css ${leaving ? 'is-leaving' : ''}`} role="dialog" aria-label="Welcome to Rathinam Toastmasters Club">
      <header className="welcome3d-brand" style={{ animationDelay: '0.4s' }}>
        <img src="/assets/toastmasters-logo.png" alt="" />
        <span />
        <img src="/assets/rathinam-logo.png" alt="" />
      </header>
      <div className="welcome-css-stage" aria-hidden="true">
        <div className="welcome-css-curtain left" />
        <div className="welcome-css-curtain right" />
        <div className="welcome-css-sun" />
        <div className="welcome-css-text">
          <span className="welcome-css-small">Welcome to</span>
          <span className="welcome-css-big">Rathinam</span>
          <span className="welcome-css-big welcome-css-club">Toastmasters Club</span>
        </div>
      </div>
      <footer className="welcome3d-foot">
        <p className="welcome3d-tag" style={{ animationDelay: '1.6s' }}>Speak · Lead · Grow</p>
        <button type="button" className="welcome3d-enter is-ready" onClick={finish}>
          Enter the club
        </button>
      </footer>
      <button type="button" className="welcome3d-skip" onClick={finish}>
        Skip
      </button>
    </div>
  );
};

export default WelcomeFallback;
