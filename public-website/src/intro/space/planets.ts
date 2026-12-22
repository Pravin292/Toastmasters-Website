/**
 * The Solar System at a cinematic, compressed scale.
 *
 * Real distances and sizes cannot share one screen (the Sun is 109 Earths wide; Neptune is 30 times further out than
 * Earth), so radii and distances are compressed while everything that identifies the system is kept real:
 * the order and relative sizes of the planets, orbital periods (in proportion), axial tilts, orbital inclinations,
 * retrograde spins (Venus, Uranus), the direction of orbit (anticlockwise seen from the north), and the planets'
 * actual positions around the Sun on the date of the visit (from their J2000 mean longitudes).
 */

export const SPACE = '/assets/space/';

/** Intro seconds per Earth year. Mercury laps the Sun in about 29 s, Neptune barely moves: as in reality. */
export const YEAR = 120;
/** Intro seconds per Earth rotation (sidereal day), slowed so the surface drifts rather than spins. */
export const DAY = 95;

export interface PlanetSpec {
  id: string;
  name: string;
  texture: string;
  /** Compressed radius (Earth = 1). Real ratio in the comment. */
  radius: number;
  /** Compressed orbital radius in scene units. */
  orbit: number;
  /** Orbital period in Earth years (real). */
  period: number;
  /** Rotation period in Earth days (real; negative is retrograde). */
  day: number;
  /** Axial tilt in degrees (real). */
  tilt: number;
  /** Orbital inclination to the ecliptic in degrees (real). */
  inclination: number;
  /** Mean longitude at J2000 (degrees) and its daily rate (degrees/day). */
  L0: number;
  rate: number;
  rings?: { inner: number; outer: number; texture: string };
}

export const PLANETS: PlanetSpec[] = [
  { id: 'mercury', name: 'Mercury', texture: 'mercury.jpg', radius: 0.38, orbit: 12, period: 0.241, day: 58.6, tilt: 0.03, inclination: 7.0, L0: 252.25, rate: 4.09233 },
  { id: 'venus', name: 'Venus', texture: 'venus.jpg', radius: 0.95, orbit: 17, period: 0.615, day: -243.0, tilt: 2.6, inclination: 3.39, L0: 181.98, rate: 1.60213 },
  { id: 'earth', name: 'Earth', texture: 'earth-day.jpg', radius: 1, orbit: 23, period: 1, day: 0.997, tilt: 23.44, inclination: 0, L0: 100.46, rate: 0.98561 },
  { id: 'mars', name: 'Mars', texture: 'mars.jpg', radius: 0.53, orbit: 30, period: 1.881, day: 1.026, tilt: 25.19, inclination: 1.85, L0: 355.45, rate: 0.52403 },
  // Jupiter is really 11.2 Earths wide and Saturn 9.4: compressed so the inner planets stay visible beside them.
  { id: 'jupiter', name: 'Jupiter', texture: 'jupiter.jpg', radius: 3.3, orbit: 46, period: 11.86, day: 0.414, tilt: 3.13, inclination: 1.3, L0: 34.4, rate: 0.08309 },
  {
    id: 'saturn', name: 'Saturn', texture: 'saturn.jpg', radius: 2.8, orbit: 62, period: 29.46, day: 0.444, tilt: 26.73, inclination: 2.49, L0: 49.94, rate: 0.03346,
    rings: { inner: 1.24, outer: 2.27, texture: 'saturn-ring.png' },
  },
  { id: 'uranus', name: 'Uranus', texture: 'uranus.jpg', radius: 1.6, orbit: 78, period: 84.01, day: -0.718, tilt: 97.77, inclination: 0.77, L0: 313.23, rate: 0.01173 },
  { id: 'neptune', name: 'Neptune', texture: 'neptune.jpg', radius: 1.55, orbit: 92, period: 164.8, day: 0.671, tilt: 28.32, inclination: 1.77, L0: 304.88, rate: 0.00598 },
];

export const SUN_RADIUS = 4.4;
export const EARTH = PLANETS.find((p) => p.id === 'earth')!;
export const MOON = { radius: 0.27, orbit: 2.7, periodDays: 27.32, texture: 'moon.jpg' };

const deg = Math.PI / 180;

/** Days from J2000 (2000-01-01 12:00 TT) to now. */
export function daysSinceJ2000(date = new Date()) {
  return (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000;
}

/** Angle around the Sun (radians) at intro time t, starting from where the planet really is today. */
export function orbitalAngle(p: PlanetSpec, t: number, startDays: number) {
  const L = (p.L0 + p.rate * startDays) * deg;
  return L + (2 * Math.PI * t) / (p.period * YEAR);
}

/**
 * Position on the (slightly inclined) orbit. The ecliptic is the x–z plane, north is +y, and an increasing angle
 * moves anticlockwise seen from the north: x = r cos a, z = −r sin a.
 */
export function orbitalPosition(p: PlanetSpec, t: number, startDays: number, out: { x: number; y: number; z: number }) {
  const a = orbitalAngle(p, t, startDays);
  const i = p.inclination * deg;
  const x = p.orbit * Math.cos(a);
  const zFlat = -p.orbit * Math.sin(a);
  out.x = x;
  out.y = -zFlat * Math.sin(i) * 0.5;
  out.z = zFlat * Math.cos(i);
  return out;
}

/** Spin angle (radians) at intro time t. */
export const spinAngle = (p: PlanetSpec, t: number) => (2 * Math.PI * t) / (p.day * DAY);

export const tiltRad = (p: PlanetSpec) => p.tilt * deg;
