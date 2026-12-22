/**
 * Every timing in the introduction, in seconds of intro time. One place to retime the whole film.
 * The intro clock is driven by a single GSAP timeline, so skip and replay are exact.
 */
export const T = {
  /** Wide view of the Solar System; the planets keep orbiting throughout. */
  systemStart: 0,
  /** The camera leaves the wide view and starts the journey to Earth. */
  travelStart: 5.5,
  /** Earth fills most of the frame, sunlit, and the camera drifts slowly round it towards India. */
  earthArrive: 10.6,
  /** The camera is over India at the scale of the first satellite image: globe hands over to imagery. */
  handoff: 17.4,
  /** Globe-to-satellite cross-fade length (centred on handoff). It opens from the centre outwards. */
  handoffFade: 1.8,
  /** Arrival over each place on the descent (zoom levels are in geo-route.json). */
  stops: { india: 18.2, 'tamil-nadu': 21.2, coimbatore: 24.6, eachanari: 28.1, campus: 31.8 },
  /** Optional official campus media (see campusMedia.ts) plays from here, each item for this long. */
  campusMediaStart: 32.6,
  campusMediaEach: 4.0,
  /** After arrival over the campus (or the campus media), the screen goes to black for the finale. */
  blackDelay: 0.6,
  blackFade: 0.7,
  /** The finale on black, relative to the moment it is fully black: WELCOME, then the logo, then the club name. */
  finale: { welcome: 0.1, logo: 0.95, name: 1.55 },
  /** Letter stagger and duration for the 3D letter reveals. */
  letterStagger: { welcome: 0.07, name: 0.032 },
  letterDuration: 0.75,
  /** Hold on the complete finale before it fades to the homepage. */
  finaleHold: 1.5,
  /** The black finale fades away to reveal the homepage. */
  homeTransition: 0.9,
  /** Once the visitor scrolls, whatever is left of the film plays out within this many seconds. */
  hurry: 5.5,
} as const;

/** The finale: WELCOME, the official Toastmasters emblem, then the club name. */
export const WELCOME = 'WELCOME';
export const CLUB_NAME = 'Rathinam Toastmasters Club';

/**
 * Space ambience level over time (0–1, before the visitor's mute). It belongs to the Solar System: it swells there,
 * stays with the flight to Earth and fades away during the descent to the campus.
 */
export const AMBIENCE = { fadeIn: 3.0, fadeOutStart: 19.5, fadeOutEnd: 27.0 } as const;
