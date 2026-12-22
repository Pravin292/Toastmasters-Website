import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../../motion/motion';
import { VantaNet } from './VantaNet';
import { humanize } from '../../utils/format';
import { Meeting } from '../../types';
import '../../styles/hero.css';

interface StageHeroProps {
  firstName: string;
  /** The next meeting that has not finished, if there is one. */
  meeting: Meeting | null;
  /** The role this member holds at that meeting, if they have signed up. */
  myRole: string | null;
  onOpenMeeting: (id: string) => void;
  onSignUp: () => void;
}

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

/** Days, hours and minutes until a time; all zero once it has started. */
const until = (iso: string, now: number) => {
  const ms = Math.max(0, new Date(iso).getTime() - now);
  return { d: Math.floor(ms / 864e5), h: Math.floor((ms % 864e5) / 36e5), m: Math.floor((ms % 36e5) / 6e4), started: ms === 0 };
};

/**
 * The dashboard's opening: a stage, a spotlight that follows the pointer, and the one thing a member
 * came to learn, which is when the next meeting is and whether they have a part in it.
 * The three small lights are the Timer's: green when you have a role, yellow when you have not signed up yet,
 * red when the meeting is under way.
 */
export const StageHero: React.FC<StageHeroProps> = ({ firstName, meeting, myRole, onOpenMeeting, onSignUp }) => {
  const root = useRef<HTMLElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const left = useMemo(() => (meeting ? until(meeting.meetingStart, now) : null), [meeting, now]);
  const live = meeting?.status === 'IN_PROGRESS' || !!left?.started;
  const light: 'green' | 'yellow' | 'red' = live ? 'red' : myRole ? 'green' : 'yellow';
  const lightText = live ? 'Under way now' : myRole ? 'You have a role' : 'No role yet';

  // Entrance, and the spotlight that follows the pointer (transform only, one tween per axis).
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('.stage-hero-in', { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09, clearProps: 'transform,opacity' });
      gsap.from('.excom-people', { y: 50, opacity: 0, duration: 1.1, ease: 'power3.out', delay: 0.2, clearProps: 'transform,opacity' });
    }, el);

    let off = () => {};
    if (spot.current && window.matchMedia('(pointer: fine)').matches) {
      const sx = gsap.quickTo(spot.current, 'x', { duration: 0.9, ease: 'power3.out' });
      const sy = gsap.quickTo(spot.current, 'y', { duration: 0.9, ease: 'power3.out' });
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        sx(e.clientX - r.left);
        sy(e.clientY - r.top);
      };
      el.addEventListener('pointermove', move);
      off = () => el.removeEventListener('pointermove', move);
    }
    return () => {
      off();
      ctx.revert();
    };
  }, []);

  return (
    <section className="stage-hero" ref={root}>
      <VantaNet background={0x004165} color={0x2aa0e0} />
      <div className="stage-hero-spot" ref={spot} aria-hidden="true" />

      <div className="stage-hero-copy">
        <p className="stage-hero-in label stage-hero-kicker">Rathinam Toastmasters · District 230</p>
        <h1 className="stage-hero-in stage-hero-title">
          {greeting()},<br />
          {firstName}.
        </h1>

        {meeting ? (
          <div className="stage-hero-in stage-hero-next">
            <div className="timer-lights" role="img" aria-label={lightText}>
              <i className={light === 'green' ? 'on green' : 'green'} />
              <i className={light === 'yellow' ? 'on yellow' : 'yellow'} />
              <i className={light === 'red' ? 'on red' : 'red'} />
            </div>
            <div>
              <p className="label">
                Next meeting · No. {meeting.meetingNumber} · {lightText}
              </p>
              <p className="stage-hero-theme">{meeting.theme || `${humanize(meeting.meetingType)} meeting`}</p>
              <p className="stage-hero-when">
                {new Date(meeting.meetingStart).toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}
                {myRole && <> · You are <strong>{myRole}</strong></>}
              </p>
            </div>
            {left && !live && (
              <div className="stage-hero-count" aria-label={`${left.d} days ${left.h} hours ${left.m} minutes to go`}>
                <span><b>{left.d}</b>d</span>
                <span><b>{left.h}</b>h</span>
                <span><b>{left.m}</b>m</span>
              </div>
            )}
          </div>
        ) : (
          <p className="stage-hero-in stage-hero-when">No meeting is scheduled yet. When an officer schedules one, it appears here.</p>
        )}

        <div className="stage-hero-in excom-actions">
          {meeting && (
            <button type="button" className="btn btn-gold" onClick={() => (myRole ? onOpenMeeting(meeting.id) : onSignUp())}>
              {myRole ? 'Open the meeting' : 'Take a role'} <ChevronRight size={16} aria-hidden="true" />
            </button>
          )}
          {meeting && !myRole && (
            <button type="button" className="btn btn-secondary" onClick={() => onOpenMeeting(meeting.id)}>
              See the agenda
            </button>
          )}
        </div>
      </div>

      <div className="excom-stage">
        <img className="excom-people" src="/assets/excomm-persons-clean.png" alt="The Rathinam Toastmasters Club executive committee" />
      </div>
    </section>
  );
};
