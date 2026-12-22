import route from '../config/geo-route.json';
import { T } from '../config/timeline';

/**
 * The aerial descent, India → Tamil Nadu → Coimbatore → Eachanari → Rathinam Technical Campus.
 * Positions are web-Mercator (0..1 across the world); zoom Z is the web-map zoom (256 · 2^Z pixels round the world).
 * scripts/build-satellite.py uses the same route and the same centre() so the imagery always covers the camera.
 */

export interface Stop {
  id: keyof typeof T.stops;
  name: string;
  lat: number;
  lon: number;
  z: number;
}

export const STOPS = route.stops as Stop[];
export const IMAGERY = route.imagery;
export const CAMPUS = STOPS[STOPS.length - 1];

/** Zoom at which the globe hands over to the first satellite image, and the zoom speed (levels/s) at that moment. */
export const HANDOFF_Z = 5.35;
export const HANDOFF_RATE = 0.34;
/** A satellite level fades in over this many zoom levels before its own zoom (must match build-satellite.py). */
export const FADE_IN = 0.6;
/** Gentle push-in after arriving over the campus, so the final frame is alive rather than frozen. */
export const SETTLE_Z = 0.28;
export const SETTLE_SECONDS = 9;

export const routeStart = () => STOPS[0];

export function mercator(lat: number, lon: number) {
  const s = Math.sin((lat * Math.PI) / 180);
  return { x: (lon + 180) / 360, y: 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) };
}

export function metresPerPixel(lat: number, z: number) {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, z);
}

const smoother = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

const merc = STOPS.map((s) => mercator(s.lat, s.lon));

/** Where the camera looks at zoom Z: it glides between stops, arriving over each as the zoom reaches it. */
export function centre(Z: number, out = { x: 0, y: 0 }) {
  if (Z <= STOPS[0].z) return Object.assign(out, merc[0]);
  for (let i = 1; i < STOPS.length; i++) {
    if (Z <= STOPS[i].z) {
      const t = smoother((Z - STOPS[i - 1].z) / (STOPS[i].z - STOPS[i - 1].z));
      out.x = merc[i - 1].x + (merc[i].x - merc[i - 1].x) * t;
      out.y = merc[i - 1].y + (merc[i].y - merc[i - 1].y) * t;
      return out;
    }
  }
  return Object.assign(out, merc[merc.length - 1]);
}

/**
 * Zoom over time: a smooth (C1) curve through the hand-off and each stop. It slows over every place without ever
 * stopping dead, like a drone descending with intent.
 */
const knots = [
  { t: T.handoff, z: HANDOFF_Z, m: HANDOFF_RATE },
  ...STOPS.map((s) => ({ t: T.stops[s.id], z: s.z, m: 0 })),
];
for (let i = 1; i < knots.length - 1; i++) {
  const before = (knots[i].z - knots[i - 1].z) / (knots[i].t - knots[i - 1].t);
  const after = (knots[i + 1].z - knots[i].z) / (knots[i + 1].t - knots[i].t);
  knots[i].m = 0.38 * Math.min(before, after);
}
knots[knots.length - 1].m = SETTLE_Z / SETTLE_SECONDS;

export const DESCENT_END = knots[knots.length - 1].t;

export function zoomAt(t: number) {
  if (t <= knots[0].t) return HANDOFF_Z + HANDOFF_RATE * (t - knots[0].t);
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1];
    const b = knots[i];
    if (t <= b.t) {
      const h = b.t - a.t;
      const u = (t - a.t) / h;
      const u2 = u * u;
      const u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * a.z + (u3 - 2 * u2 + u) * h * a.m + (-2 * u3 + 3 * u2) * b.z + (u3 - u2) * h * b.m;
    }
  }
  // Settle: ease out of the last knot's slope.
  const last = knots[knots.length - 1];
  const x = Math.min(1, (t - last.t) / SETTLE_SECONDS);
  return last.z + SETTLE_Z * (1 - Math.pow(1 - x, 2));
}

/** The stop the camera is closest to arriving at, with how far (in seconds) from its arrival time. */
export function nearestStop(t: number) {
  let best = STOPS[0];
  let dt = Infinity;
  for (const s of STOPS) {
    const d = t - T.stops[s.id];
    if (Math.abs(d) < Math.abs(dt)) {
      dt = d;
      best = s;
    }
  }
  return { stop: best, dt };
}

export function formatCoords(lat: number, lon: number) {
  return `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
}
