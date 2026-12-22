import { useEffect, useRef, useState } from 'react';
import { useAutoAdvance } from '../lib/useAutoAdvance';
import { COPY } from '../content/copy';

const INTERVAL = 3500;

/**
 * Skills that stay with you: one skill at a time, each on stage for 3.5 seconds. The next one glides in from the
 * right as the last one drifts out to the left. Every skill sits in the same grid cell, so the stage is always as
 * tall as the longest one and nothing below it moves. The segments underneath show where the showcase is and fill
 * up while a skill is on stage (they are an indicator only: the showcase runs on its own).
 * (The leadership team and the gallery each move differently: see LeadershipSection and GallerySection.)
 */
export function SkillsShowcase() {
  const skills = COPY.skills;
  const n = skills.length;
  const auto = useAutoAdvance(n, INTERVAL);
  const current = auto.index;
  const [leaving, setLeaving] = useState<number | null>(null);
  const last = useRef(current);

  useEffect(() => {
    if (last.current === current) return;
    setLeaving(last.current);
    last.current = current;
    const t = window.setTimeout(() => setLeaving(null), 1000);
    return () => window.clearTimeout(t);
  }, [current]);

  return (
    <div className="skills-show" {...auto.bind} role="group" aria-roledescription="carousel" aria-labelledby="skills-title">
      <ol className="skills-show__stage" aria-live={auto.running ? 'off' : 'polite'}>
        {skills.map((s, i) => (
          <li
            key={s.title}
            className="skills-show__item"
            data-state={i === current ? 'on' : i === leaving ? 'off' : undefined}
            aria-hidden={i === current ? undefined : true}
          >
            <span className="skills-show__no">{String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>
            <h4 className="skills-show__title">{s.title}</h4>
            <p className="skills-show__text">{s.text}</p>
          </li>
        ))}
      </ol>
      <div className="skills-show__steps" aria-hidden="true">
        {skills.map((s, i) => (
          <span key={s.title} className="skills-show__track">
            {i === current && <span key={`${auto.tick}-${auto.running}`} className="skills-show__fill" data-running={auto.running || undefined} style={{ animationDuration: `${INTERVAL}ms` }} />}
          </span>
        ))}
      </div>
    </div>
  );
}
