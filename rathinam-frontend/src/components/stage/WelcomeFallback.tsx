import React, { useEffect, useRef, useState } from 'react';
import '../../styles/welcome.css';

/** The same opening for browsers that cannot draw WebGL: a lit stage made with CSS. Click "Enter the club" to go in. */
const WelcomeFallback: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [phase, setPhase] = useState<'intro' | 'flying' | 'gone'>('intro');
  const done = useRef(false);

  const enter = () => {
    if (phase !== 'intro') return;
    setPhase('flying');
    setTimeout(() => {
      if (done.current) return;
      done.current = true;
      setPhase('gone');
      setTimeout(onDone, 600);
    }, 1700);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') enter();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  return (
    <div className={`welcome3d welcome-real welcome-css ${phase === 'gone' ? 'is-leaving' : ''} ${phase === 'flying' ? 'is-flying' : ''}`} role="dialog" aria-label="Welcome to Rathinam Toastmasters Club">
      <div className="welcome-hall" aria-hidden="true">
        <div className="welcome-hall-curtain left" />
        <div className="welcome-hall-curtain right" />
        <div className="welcome-hall-beam" />
        <img className="welcome-hall-logo" src="/assets/toastmasters-logo.png" alt="" />
        <div className="welcome-hall-stage" />
        <div className="welcome-hall-lectern" />
      </div>
      <div className="welcome-vignette" aria-hidden="true" />

      <header className="welcome3d-brand">
        <img src="/assets/toastmasters-logo.png" alt="" />
        <span />
        <img src="/assets/rathinam-logo.png" alt="" />
      </header>

      <h1 className="welcome-name" aria-label="Welcome to Rathinam Toastmasters Club">
        <span className="welcome-name-small">Welcome to</span>
        <span className="welcome-name-word" style={{ animationDelay: '0.9s' }}>Rathinam Toastmasters Club</span>
        <span className="welcome-name-tag" style={{ animationDelay: '1.7s' }}>Speak with confidence. Lead with purpose.</span>
      </h1>

      <button type="button" className="welcome3d-skip" onClick={() => { done.current = true; setPhase('gone'); setTimeout(onDone, 500); }}>Skip</button>
      <footer className="welcome3d-foot">
        <button type="button" className="welcome3d-enter is-ready" onClick={enter}>Enter the club</button>
      </footer>
    </div>
  );
};

export default WelcomeFallback;
