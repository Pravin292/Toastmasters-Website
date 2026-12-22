import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { createClock } from './clock';
import { T, CLUB_NAME } from './config/timeline';
import { CAMPUS_MEDIA } from './config/campusMedia';
import { preload } from './config/assets';
import { STOPS, IMAGERY, zoomAt, formatCoords } from './geo/route';
import { SatelliteLayer, type SatelliteHandle } from './geo/SatelliteLayer';
import { Finale } from './finale/Finale';
import { SpaceAmbience } from './audio/ambience';
import { IntroGate } from './IntroGate';
import { IntroControls } from './IntroControls';
import { SceneBoundary } from './SceneBoundary';
import { hasWebGL } from '../lib/capabilities';
import { prefersReducedMotion } from '../motion/useReducedMotion';
import './intro.css';

const SpaceScene = lazy(() => import('./space/SpaceScene'));

/** What the film ended on, so the homepage's framed view can continue from exactly the same picture. */
export interface FinalView {
  Z: number;
}

interface Props {
  /** Replay: start as soon as the assets are ready, with the sound choice already made. */
  autoStart?: { withSound: boolean } | null;
  onDone: (view: FinalView) => void;
}

type Stage = 'gate' | 'playing' | 'leaving';

const today = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

interface Caption {
  id: string;
  title: string;
  detail: string;
  from: number;
  to: number;
}

export function IntroExperience({ autoStart, onDone }: Props) {
  const reduced = useMemo(prefersReducedMotion, []);
  const [webgl, setWebgl] = useState(() => hasWebGL() && !reduced);
  const [spaceMounted, setSpaceMounted] = useState(webgl);
  const [spaceReady, setSpaceReady] = useState(false);
  const [spaceActive, setSpaceActive] = useState(true);
  const [progress, setProgress] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);
  const [stage, setStage] = useState<Stage>('gate');
  const [muted, setMuted] = useState(true);
  const sound = useMemo(() => new SpaceAmbience(), []);
  const canSound = SpaceAmbience.supported;
  const clock = useMemo(createClock, []);
  const tl = useRef<gsap.core.Timeline | null>(null);

  const root = useRef<HTMLDivElement>(null);
  const spaceLayer = useRef<HTMLDivElement>(null);
  const satLayer = useRef<HTMLDivElement>(null);
  const sat = useRef<SatelliteHandle>(null);
  const dip = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const finale = useRef<HTMLDivElement>(null);
  const scrollCue = useRef<HTMLParagraphElement>(null);
  const captions = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const credit = useRef<HTMLParagraphElement>(null);

  const ready = assetsReady && (!webgl || spaceReady);
  const mediaCount = CAMPUS_MEDIA.length;

  // ── Schedule ─────────────────────────────────────────────────────────
  const schedule = useMemo(() => {
    if (reduced) {
      // Reduced motion: three still views joined by soft dips, then the title fades in whole.
      const stills = [
        { at: 0, Z: STOPS[0].z, stop: STOPS[0] },
        { at: 3.0, Z: STOPS[2].z, stop: STOPS[2] },
        { at: 6.0, Z: STOPS[4].z + 0.2, stop: STOPS[4] },
      ];
      const blackAt = 8.0;
      const finaleAt = blackAt + 0.6;
      const outAt = finaleAt + 3.4;
      return { start: 0, stills, blackAt, finaleAt, outAt, end: outAt + T.homeTransition };
    }
    const descentEnd = T.stops.campus;
    const mediaEnd = mediaCount ? T.campusMediaStart + mediaCount * T.campusMediaEach : descentEnd;
    const blackAt = mediaEnd + T.blackDelay;
    const finaleAt = blackAt + T.blackFade;
    const nameLetters = CLUB_NAME.length;
    const outAt = finaleAt + T.finale.name + nameLetters * T.letterStagger.name + T.letterDuration + T.finaleHold;
    return {
      start: webgl ? 0 : T.handoff - 0.6,
      stills: null,
      blackAt,
      finaleAt,
      outAt,
      end: outAt + T.homeTransition,
    };
  }, [reduced, webgl, mediaCount]);

  const captionList: Caption[] = useMemo(() => {
    if (reduced) {
      return schedule.stills!.map((s, i, all) => ({
        id: s.stop.id,
        title: s.stop.name,
        detail: formatCoords(s.stop.lat, s.stop.lon),
        from: s.at + 0.3,
        to: i < all.length - 1 ? all[i + 1].at - 0.2 : schedule.blackAt,
      }));
    }
    const list: Caption[] = [];
    if (webgl) {
      list.push({ id: 'system', title: 'The Solar System', detail: `Planets in their positions for ${today}. Sizes and distances compressed.`, from: 1.2, to: T.travelStart + 0.4 });
      list.push({ id: 'earth', title: 'Earth', detail: 'Third planet from the Sun', from: T.earthArrive - 0.6, to: T.handoff - 1.8 });
    }
    STOPS.forEach((s, i) => {
      const at = T.stops[s.id];
      const next = STOPS[i + 1];
      list.push({
        id: s.id,
        title: s.name,
        detail: formatCoords(s.lat, s.lon),
        from: at - 0.5,
        to: next ? T.stops[next.id] - 1.0 : schedule.blackAt,
      });
    });
    return list;
  }, [reduced, webgl, schedule]);

  // ── Loading ──────────────────────────────────────────────────────────
  useEffect(() => {
    document.documentElement.dataset.intro = 'playing';
    let alive = true;
    const plan = preload(webgl, (p) => alive && setProgress(p));
    plan.critical.then(() => alive && setAssetsReady(true));
    plan.rest.catch(() => undefined);
    return () => {
      alive = false;
      sound.dispose();
      tl.current?.kill();
      document.documentElement.dataset.intro = 'done';
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Finishing ────────────────────────────────────────────────────────
  const finished = useRef(false);
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    window.scrollTo(0, 0);
    sound.stop();
    onDone({ Z: reduced ? STOPS[4].z + 0.2 : zoomAt(schedule.end) });
  }, [onDone, reduced, schedule.end, sound]);

  const hurryRun = useRef<gsap.core.Timeline | null>(null);
  const skip = useCallback(() => {
    hurryRun.current?.kill();
    tl.current?.pause();
    sound.stop();
    setStage('leaving');
    gsap.to(root.current, { autoAlpha: 0, duration: 0.5, ease: 'power2.out', onComplete: finish });
  }, [finish, sound]);

  // Esc skips at any time.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && skip();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [skip]);

  // ── The film ─────────────────────────────────────────────────────────
  const begin = useCallback(
    (withSound: boolean) => {
      if (stage !== 'gate') return;
      if (withSound) sound.unlock();
      sound.setMuted(!withSound);
      setMuted(!withSound);
      setStage('playing');

      const s = schedule;
      const zoomFor = (t: number) => {
        if (!s.stills) return zoomAt(t);
        let Z = s.stills[0].Z;
        for (const st of s.stills) if (t >= st.at) Z = st.Z;
        return Z;
      };
      const markerAt = (t: number) => {
        const from = s.stills ? s.stills[2].at : T.stops.campus - 1.4;
        // Appears on arrival over the campus, then steps aside for the title.
        const on = Math.min(1, Math.max(0, (t - from) / 1.2));
        const off = Math.min(1, Math.max(0, (t - (s.blackAt - 0.9)) / 0.8));
        return on * (1 - off);
      };


      const timeline = gsap.timeline({
        paused: true,
        onUpdate: () => {
          const t = timeline.time();
          clock.t = t;
          sound.follow(t);
          if (s.stills || !webgl || t > T.handoff - T.handoffFade) sat.current?.draw(zoomFor(t), markerAt(t));
        },
        onComplete: finish,
      });
      tl.current = timeline;
      timeline.to({}, { duration: s.end }, 0);

      // Layers.
      if (webgl && !s.stills) {
        timeline.fromTo(spaceLayer.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.8, ease: 'power1.out' }, 0);
        // Globe to satellite: the imagery opens from the centre of the frame (where the two line up exactly) outwards,
        // over the globe, while the globe's clouds have already cleared. Then the globe is let go underneath.
        const fadeFrom = T.handoff - T.handoffFade / 2;
        const fadeTo = T.handoff + T.handoffFade / 2;
        timeline.set(satLayer.current, { attr: { 'data-opening': '' } }, 0);
        timeline.fromTo(satLayer.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: T.handoffFade * 0.55, ease: 'sine.out', immediateRender: true }, fadeFrom);
        timeline.fromTo(satLayer.current, { '--open': 0 }, { '--open': 1.2, duration: T.handoffFade, ease: 'sine.inOut', immediateRender: true }, fadeFrom);
        timeline.call(() => satLayer.current?.removeAttribute('data-opening'), [], fadeTo + 0.02);
        timeline.call(() => satLayer.current?.setAttribute('data-opening', ''), [], fadeTo - 0.02);
        timeline.to(spaceLayer.current, { autoAlpha: 0, duration: 0.3, ease: 'none' }, fadeTo - 0.3);
        // The 3D scene stops drawing once hidden (unmounting mid-film would cost a frame); it is released at the end.
        timeline.call(() => setSpaceActive(false), [], fadeTo + 0.1);
        timeline.call(() => setSpaceActive(true), [], T.handoff - T.handoffFade);
      } else {
        timeline.set(satLayer.current, { autoAlpha: 1 }, 0);
        timeline.fromTo(dip.current, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.9 }, s.start);
      }
      if (s.stills) {
        s.stills.slice(1).forEach((st) => {
          timeline.to(dip.current, { autoAlpha: 1, duration: 0.3, ease: 'power1.in' }, st.at - 0.3);
          timeline.to(dip.current, { autoAlpha: 0, duration: 0.45, ease: 'power1.out' }, st.at);
        });
      }

      // Place captions and attribution.
      captionList.forEach((c) => {
        const el = captions.current?.querySelector(`[data-caption="${c.id}"]`);
        if (!el) return;
        timeline.fromTo(el, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power2.out' }, c.from);
        timeline.to(el, { autoAlpha: 0, y: -6, duration: 0.6, ease: 'power1.in' }, c.to);
      });
      timeline.fromTo(credit.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, webgl && !s.stills ? T.handoff : s.start);
      timeline.to(credit.current, { autoAlpha: 0, duration: 0.5 }, s.blackAt);

      // Official campus media, if any has been supplied.
      if (mediaCount && !s.stills) {
        const items = media.current?.querySelectorAll<HTMLElement>('[data-media]') ?? [];
        items.forEach((el, i) => {
          const at = T.campusMediaStart + i * T.campusMediaEach;
          timeline.fromTo(el, { autoAlpha: 0, scale: 1.06 }, { autoAlpha: 1, scale: 1, duration: 1.2, ease: 'sine.inOut' }, at - 0.6);
          timeline.to(el, { scale: 1.0, duration: T.campusMediaEach }, at);
          if (i < items.length - 1) timeline.to(el, { autoAlpha: 0, duration: 0.9 }, at + T.campusMediaEach - 0.3);
        });
      }

      // The scroll cue, for the whole journey (scrolling plays the rest of the film quickly).
      timeline.fromTo(scrollCue.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: 'sine.out' }, s.start + 1.0);
      timeline.to(scrollCue.current, { autoAlpha: 0, duration: 0.4 }, s.blackAt - 0.4);

      // The finale, on black: WELCOME, then the official Toastmasters emblem, then the club name, each letter
      // turning in from below in 3D.
      const part = (name: string) => finale.current?.querySelector<HTMLElement>(`[data-part="${name}"]`) ?? null;
      const letters = (name: string) => Array.from(part(name)?.querySelectorAll<HTMLElement>('[data-char]') ?? []);
      timeline.fromTo(scrim.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: s.stills ? 0.5 : T.blackFade, ease: 'sine.inOut' }, s.blackAt);
      timeline.to(controls.current, { autoAlpha: 0.75, duration: 0.4 }, s.blackAt);
      const f = s.finaleAt;
      if (s.stills) {
        timeline.fromTo(letters('welcome'), { opacity: 0 }, { opacity: 1, duration: 0.6 }, f);
        timeline.fromTo(part('logo'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, f + 0.8);
        timeline.fromTo(letters('name'), { opacity: 0 }, { opacity: 1, duration: 0.6 }, f + 1.6);
      } else {
        const turnIn = (els: HTMLElement[], stagger: number, at: number) =>
          timeline.fromTo(
            els,
            { opacity: 0, rotateX: -100, yPercent: 40, z: -60 },
            { opacity: 1, rotateX: 0, yPercent: 0, z: 0, duration: T.letterDuration, ease: 'back.out(1.6)', stagger },
            at,
          );
        turnIn(letters('welcome'), T.letterStagger.welcome, f + T.finale.welcome);
        timeline.fromTo(
          part('logo'),
          { autoAlpha: 0, rotateY: -90, scale: 0.82, transformPerspective: 900 },
          { autoAlpha: 1, rotateY: 0, scale: 1, duration: 0.95, ease: 'expo.out' },
          f + T.finale.logo,
        );
        turnIn(letters('name'), T.letterStagger.name, f + T.finale.name);
      }

      // Into the homepage: the black finale fades away and the page settles in beneath it.
      timeline.call(() => {
        window.scrollTo(0, 0);
        document.documentElement.dataset.intro = 'done';
      }, [], s.outAt + 0.2);
      timeline.to(root.current, { autoAlpha: 0, duration: T.homeTransition, ease: 'power2.inOut' }, s.outAt);

      // Review hook (?debug): lets the verification script seek the film and measure frame pacing.
      if (new URLSearchParams(window.location.search).has('debug')) {
        (window as unknown as { __intro: unknown }).__intro = { timeline, clock, end: s.end };
      }
      timeline.play(s.start, true);
      if (s.start > 0) clock.t = s.start;
    },
    [stage, schedule, captionList, sound, clock, webgl, finish, mediaCount],
  );

  // Replay starts on its own once ready (the visitor already chose sound with the replay click).
  useEffect(() => {
    if (autoStart && ready && stage === 'gate') begin(autoStart.withSound);
  }, [autoStart, ready, stage, begin]);

  // ── Scrolling: the visitor wants to get on, so whatever is left plays out within T.hurry seconds ─────────────
  // The rest of the journey races by in a little over a second (it is the same film, just faster), then the finale
  // gets the remaining time so WELCOME, the emblem and the name are still seen.
  const hurry = useCallback(() => {
    const timeline = tl.current;
    if (!timeline || stage !== 'playing' || hurryRun.current || finished.current) return;
    root.current?.setAttribute('data-hurry', '');
    const s = schedule;
    const now = timeline.time();
    if (s.end - now <= T.hurry) return; // already this close to the end
    timeline.pause();
    const run = gsap.timeline({ onComplete: finish });
    if (now < s.blackAt) {
      const journey = T.hurry * 0.4;
      run.add(timeline.tweenTo(s.blackAt, { duration: journey, ease: 'power1.in' }));
      run.add(timeline.tweenTo(s.end, { duration: T.hurry - journey, ease: 'none' }));
    } else {
      run.add(timeline.tweenTo(s.end, { duration: T.hurry, ease: 'none' }));
    }
    hurryRun.current = run;
  }, [stage, schedule, finish]);

  useEffect(() => {
    if (stage !== 'playing') return;
    let touchY: number | null = null;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) + Math.abs(e.deltaX) > 4) hurry();
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY;
      if (touchY !== null && y !== undefined && Math.abs(y - touchY) > 18) hurry();
    };
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key) && !(e.target instanceof HTMLButtonElement)) hurry();
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [stage, hurry]);

  useEffect(() => () => void hurryRun.current?.kill(), []);

  const toggleSound = () => {
    const next = !muted;
    if (!next) sound.unlock();
    sound.setMuted(next);
    setMuted(next);
  };

  return (
    <div ref={root} className="intro" data-stage={stage} role="region" aria-label="Introduction">
      {spaceMounted && webgl && (
        <div ref={spaceLayer} className="intro__layer intro__space">
          <SceneBoundary onError={() => { setWebgl(false); setSpaceMounted(false); }}>
            <Suspense fallback={null}>
              <SpaceScene clock={clock} active={spaceActive} dprMax={window.innerWidth < 700 ? 1.5 : 2} onReady={() => setSpaceReady(true)} />
            </Suspense>
          </SceneBoundary>
        </div>
      )}

      <div ref={satLayer} className="intro__layer intro__sat">
        <SatelliteLayer ref={sat} className="intro__canvas" />
      </div>

      {mediaCount > 0 && (
        <div ref={media} className="intro__layer intro__media">
          {CAMPUS_MEDIA.map((m) =>
            m.kind === 'video' ? (
              <video key={m.src} data-media src={m.src} muted playsInline autoPlay loop />
            ) : (
              <img key={m.src} data-media src={m.src} alt="" />
            ),
          )}
        </div>
      )}

      <div ref={dip} className="intro__layer intro__dip" />
      <div ref={scrim} className="intro__layer intro__scrim" />

      <div className="intro__title-wrap">
        <Finale ref={finale} />
      </div>

      <div ref={captions} className="intro__captions" aria-live="off">
        {captionList.map((c) => (
          <div key={c.id} className="caption" data-caption={c.id}>
            <p className="caption__title">{c.title}</p>
            <p className="caption__detail">{c.detail}</p>
          </div>
        ))}
      </div>

      <p ref={scrollCue} className="intro__scroll" aria-hidden="true">
        Scroll
        <span className="intro__scroll-line" />
      </p>

      <p ref={credit} className="intro__credit">
        Satellite imagery: {IMAGERY.name}, EOX ({IMAGERY.licence}). Contains modified Copernicus Sentinel data.
      </p>

      {stage !== 'gate' && (
        <div ref={controls}>
          <IntroControls muted={muted} canSound={canSound} onToggleSound={toggleSound} onSkip={skip} />
        </div>
      )}

      {stage === 'gate' && !autoStart && (
        <IntroGate progress={progress} ready={ready} onBegin={begin} onSkip={skip} />
      )}
      {stage === 'gate' && autoStart && <div className="intro__wait" aria-live="polite">Loading the introduction…</div>}
    </div>
  );
}
