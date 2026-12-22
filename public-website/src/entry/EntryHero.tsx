import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { hasWebGL } from '../lib/capabilities';
import { prefersReducedMotion } from '../motion/useReducedMotion';
import type { EntryProgress } from './EveningScene';
import './entry.css';

const EveningScene = lazy(() => import('./EveningScene'));

const TITLE = 'Rathinam Toastmasters Club';
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The title, split into words (which never break) and letters (which each turn in on their own). */
function LetterTitle() {
  return (
    <h1 className="entry__title" aria-label={TITLE}>
      {TITLE.split(' ').map((word, w) => (
        <span key={w} className="entry__word" aria-hidden="true">
          {Array.from(word).map((ch, i) => (
            <span key={i} className="entry__char" data-char>
              {ch}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}

/**
 * The entrance of the website. A short preloader, then an evening landscape with a column of light and the club's
 * name arriving letter by letter. Scrolling carries the visitor into the light; when it fills the screen the page
 * itself begins, in the same ivory, so there is no cut between the two.
 */
export function EntryHero({ mainId }: { mainId: string }) {
  const still = useMemo(prefersReducedMotion, []);
  const [webgl] = useState(() => hasWebGL());
  const [sceneReady, setSceneReady] = useState(!webgl);
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState(true);
  const progress = useMemo<EntryProgress>(() => ({ p: 0, mx: 0, my: 0 }), []);

  const section = useRef<HTMLElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const cue = useRef<HTMLButtonElement>(null);
  const corners = useRef<HTMLDivElement>(null);
  const flare = useRef<HTMLDivElement>(null);
  const white = useRef<HTMLDivElement>(null);
  const loader = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const ring = useRef<SVGCircleElement>(null);

  const loadedRef = useRef(false);
  loadedRef.current = loaded;
  const onSceneReady = useCallback(() => setSceneReady(true), []);
  const sceneReadyRef = useRef(sceneReady);
  sceneReadyRef.current = sceneReady;

  // The navigation waits behind the preloader (set before the first paint, so it never flashes).
  useLayoutEffect(() => {
    document.documentElement.dataset.hero = 'loading';
  }, []);

  // ── Preloader: counts up while the fonts and the scene get ready, never less than a short beat ─────────────────
  useEffect(() => {
    const shown = { v: 0 };
    let fontsDone = !document.fonts;
    document.fonts?.ready.then(() => {
      fontsDone = true;
    });
    const started = performance.now();
    let raf = 0;
    const tick = () => {
      const elapsed = performance.now() - started;
      const goal = Math.min(elapsed / (still ? 300 : 1100), (fontsDone ? 0.5 : 0.3) + (sceneReadyRef.current ? 0.5 : 0.2));
      shown.v += (goal - shown.v) * 0.12;
      const pct = Math.min(100, Math.round(shown.v * 100.4));
      if (count.current) count.current.textContent = `${pct}%`;
      if (ring.current) ring.current.style.strokeDashoffset = String(1 - shown.v);
      if (pct >= 100) {
        setLoaded(true);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [still]);
  // ── The arrival: preloader out, then the name, one letter at a time, turning in from below in 3D ────────────────
  useEffect(() => {
    if (!loaded) return;
    const chars = copy.current?.querySelectorAll('[data-char]') ?? [];
    const tl = gsap.timeline();
    tl.to(loader.current, { autoAlpha: 0, duration: 0.7, ease: 'power2.inOut' });
    if (still) {
      tl.to(chars, { opacity: 1, duration: 0.6 }, 0.2);
    } else {
      tl.fromTo(
        chars,
        { opacity: 0, rotateX: -100, yPercent: 55, z: -90 },
        { opacity: 1, rotateX: 0, yPercent: 0, z: 0, duration: 1.25, ease: 'expo.out', stagger: 0.045 },
        0.35,
      );
    }
    tl.fromTo('.entry__lead', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 1.0, ease: 'power2.out' }, still ? 0.4 : 1.35);
    tl.fromTo([cue.current, corners.current], { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.0, ease: 'power1.out' }, still ? 0.5 : 1.8);
    return () => {
      tl.kill();
    };
  }, [loaded, still]);

  // ── Scroll: progress through the entrance drives the camera, the copy and the light filling the screen ─────────
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / span));
      // The main page rises over the last screen of the entrance (see .home-hero). The light finishes filling the
      // screen when the hero has risen halfway, so its headline is already in view: there is no empty cream screen
      // between the entrance and "Find Your Voice". f runs 0 → 1 over the flight.
      const lightEnd = Math.max(0.4, 1 - (window.innerHeight * 0.5) / span);
      const f = Math.min(1, p / lightEnd);
      progress.p = f;
      const out = smooth(0.02, 0.24, f);
      if (copy.current) {
        copy.current.style.opacity = String(1 - out);
        copy.current.style.transform = `translate3d(0, ${-out * 48}px, 0) scale(${1 - out * 0.04})`;
      }
      const fade = String(1 - smooth(0.0, 0.08, f));
      if (cue.current && loaded) cue.current.style.opacity = fade;
      if (corners.current && loaded) corners.current.style.opacity = fade;
      if (flare.current) flare.current.style.opacity = String(smooth(0.52, 0.9, f));
      if (white.current) white.current.style.opacity = String(smooth(0.74, 1, f));
      document.documentElement.dataset.hero = !loadedRef.current ? 'loading' : f < 0.86 ? 'dark' : 'light';
      setActive(r.bottom > 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onPointer = (e: PointerEvent) => {
      progress.mx = (e.clientX / window.innerWidth) * 2 - 1;
      progress.my = (e.clientY / window.innerHeight) * 2 - 1;
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('pointermove', onPointer);
      delete document.documentElement.dataset.hero;
    };
  }, [progress, loaded]);

  const scrollOn = () => {
    const el = section.current;
    if (!el) return;
    const end = el.offsetTop + el.offsetHeight - window.innerHeight * 1.35;
    window.scrollTo({ top: end, behavior: still ? 'auto' : 'smooth' });
    window.setTimeout(() => document.getElementById(mainId)?.focus({ preventScroll: true }), still ? 0 : 1400);
  };

  return (
    <section ref={section} className="entry" data-still={still || undefined} aria-label="Welcome">
      <div className="entry__stage">
        {webgl ? (
          <div className="entry__scene">
            <Suspense fallback={null}>
              <EveningScene progress={progress} active={active} still={still} onReady={onSceneReady} />
            </Suspense>
          </div>
        ) : (
          <div className="entry__scene entry__scene--flat" aria-hidden="true">
            <span className="entry__flat-column" />
          </div>
        )}
        <div className="entry__shade" aria-hidden="true" />

        <div ref={copy} className="entry__copy">
          <LetterTitle />
          <p className="entry__lead">Where students find their voice, and learn to lead.</p>
        </div>

        <div ref={corners} className="entry__corners" aria-hidden="true">
          <span>Rathinam Technical Campus, Coimbatore</span>
          <span>A Toastmasters International club</span>
        </div>

        <button ref={cue} type="button" className="entry__cue" onClick={scrollOn}>
          <span className="entry__cue-ring" aria-hidden="true">
            <span className="entry__cue-dot" />
          </span>
          Scroll up
        </button>

        <div ref={flare} className="entry__flare" aria-hidden="true" />
        <div ref={white} className="entry__white" aria-hidden="true" />

        <div ref={loader} className="entry__loader" role="status" aria-live="polite">
          <svg className="entry__loader-ring" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="48" className="entry__loader-track" />
            <circle ref={ring} cx="50" cy="50" r="48" pathLength={1} className="entry__loader-fill" />
          </svg>
          <img className="entry__loader-mark" src="/assets/brand/toastmasters-logo.png" alt="" width={337} height={295} />
          <span className="entry__loader-name">Rathinam Toastmasters</span>
          <span ref={count} className="entry__loader-count">0%</span>
        </div>
      </div>
    </section>
  );
}
