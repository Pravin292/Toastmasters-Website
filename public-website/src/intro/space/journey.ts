import * as THREE from 'three';
import { T } from '../config/timeline';
import { EARTH, daysSinceJ2000, orbitalAngle, orbitalPosition, spinAngle, tiltRad } from './planets';
import { HANDOFF_Z, HANDOFF_RATE, metresPerPixel, routeStart } from '../geo/route';

/**
 * The camera's journey from the wide view of the Solar System to India, as a pure function of intro time.
 * Everything is computed (never accumulated), so the camera is always exactly where the timeline says.
 */

const EARTH_RADIUS_KM = 6371;
export const FOV = 40;
const deg = Math.PI / 180;

const v = () => new THREE.Vector3();
const Y = new THREE.Vector3(0, 1, 0);
const tmp = { x: 0, y: 0, z: 0 };

/** The Earth's north pole points to ecliptic longitude 90° (so in December the north leans away from the Sun). */
export const EARTH_TILT = new THREE.Euler(-tiltRad(EARTH), 0, 0);
const tiltQ = new THREE.Quaternion().setFromEuler(EARTH_TILT);
const tiltQInv = tiltQ.clone().invert();
export const EARTH_NORTH = new THREE.Vector3(0, 1, 0).applyQuaternion(tiltQ);

/** Unit vector for a latitude/longitude on the Earth's surface, in the Earth's own (untilted, unspun) frame. */
export function surfaceNormal(latDeg: number, lonDeg: number, out = v()) {
  const lat = latDeg * deg;
  const lon = lonDeg * deg;
  return out.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
}

export interface Journey {
  startDays: number;
  /** Extra spin so India turns into the morning light exactly when the camera arrives over it. */
  spinPhase: number;
  earthPosition(t: number, out?: THREE.Vector3): THREE.Vector3;
  earthSpin(t: number): number;
  /** Camera position, look-at target and up vector at time t, for a viewport of the given CSS height. */
  camera(t: number, viewportHeight: number, pos: THREE.Vector3, target: THREE.Vector3, up: THREE.Vector3): void;
}

/** Ease with zero speed at both ends. */
const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Cubic Hermite from p0 (slope m0) to p1 (slope m1) over u in [0, 1]. */
const hermite = (p0: number, m0: number, p1: number, m1: number, u: number) => {
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1;
};

export function createJourney(date = new Date()): Journey {
  const startDays = daysSinceJ2000(date);
  const india = routeStart();

  const earthPosition = (t: number, out = v()) => {
    orbitalPosition(EARTH, t, startDays, tmp);
    return out.set(tmp.x, tmp.y, tmp.z);
  };

  // Solve the spin phase: at the hand-off India should face a point 20° east of the Sun (late-morning light).
  const pH = earthPosition(T.handoff);
  const sunLocal = pH.clone().negate().normalize().applyQuaternion(tiltQInv);
  const sunAzimuth = Math.atan2(-sunLocal.z, sunLocal.x);
  const spinPhase = sunAzimuth + 20 * deg - india.lon * deg - spinAngle(EARTH, T.handoff);
  const earthSpin = (t: number) => spinAngle(EARTH, t) + spinPhase;

  // The wide view: high above the ecliptic, on Earth's side of the Sun, drifting slowly round.
  const earthAngleAtTravel = orbitalAngle(EARTH, T.travelStart, startDays);
  const WIDE_R = 142;
  const WIDE_EL = 36 * deg;
  const wide = (t: number, out = v()) => {
    const az = earthAngleAtTravel + 0.38 + 0.011 * (t - T.travelStart);
    return out.set(WIDE_R * Math.cos(WIDE_EL) * Math.cos(az), WIDE_R * Math.sin(WIDE_EL), -WIDE_R * Math.cos(WIDE_EL) * Math.sin(az));
  };

  /**
   * Height above the surface (in Earth radii) at which the globe shows India at the same scale as the first
   * satellite image (zoom HANDOFF_Z), so the cross-fade lines up.
   */
  const handoffAltitude = (viewportHeight: number) => {
    const kmPerPx = metresPerPixel(india.lat, HANDOFF_Z) / 1000;
    return (kmPerPx / EARTH_RADIUS_KM) * (viewportHeight / 2 / Math.tan((FOV / 2) * deg));
  };

  /**
   * Arrival view of Earth: 2.6 radii up, so the sunlit globe fills most of the frame. The camera arrives west of India
   * (towards the Sun, so the disc is fully lit) and a little south (the Indian Ocean below it), then drifts round
   * until it is exactly over India at the hand-off.
   */
  const ARRIVE_ALT = 2.6;
  const OFFSET_LON = 36;
  const OFFSET_LAT = 13;
  const drift = (t: number) => easeInOut(Math.min(1, Math.max(0, (t - T.earthArrive) / (T.handoff - T.earthArrive))));
  const local = v();
  const viewDirection = (t: number, out: THREE.Vector3) => {
    const k = 1 - drift(t);
    surfaceNormal(india.lat - OFFSET_LAT * k, india.lon - OFFSET_LON * k, local);
    return out.copy(local).applyAxisAngle(Y, earthSpin(t)).applyQuaternion(tiltQ);
  };

  const E = v();
  const W = v();
  const D = v();
  const H = v();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  const qi = new THREE.Quaternion();

  const camera: Journey['camera'] = (t, viewportHeight, pos, target, up) => {
    if (t <= T.travelStart) {
      wide(t, pos);
      target.set(0, 0, 0);
      up.copy(worldUp);
      return;
    }
    earthPosition(t, E);
    wide(T.travelStart, W);

    // Altitude on a log scale, as one smooth (C1) curve in two spans: the flight in, easing into the arrival view,
    // then a slow, steady descent that reaches the satellite descent's own zoom speed at the hand-off.
    const a0 = Math.log(W.distanceTo(earthPosition(T.travelStart, H)) - 1);
    const a1 = Math.log(ARRIVE_ALT);
    const a2 = Math.log(handoffAltitude(viewportHeight));
    const cruise = -0.12; // ln(altitude) per second while over the globe
    const handoffSlope = -HANDOFF_RATE * Math.LN2;
    let s: number;
    if (t <= T.earthArrive) {
      const h = T.earthArrive - T.travelStart;
      s = hermite(a0, 0, a1, cruise * h, (t - T.travelStart) / h);
    } else if (t <= T.handoff) {
      const h = T.handoff - T.earthArrive;
      s = hermite(a1, cruise * h, a2, handoffSlope * h, (t - T.earthArrive) / h);
    } else {
      s = a2 + handoffSlope * (t - T.handoff);
    }
    const altitude = Math.exp(s);

    // Direction from Earth to the camera: from where the wide shot was, round to the arrival view. The swing
    // happens late in the flight, when the camera is already close, so it never passes near the Sun.
    const u = Math.min(1, (t - T.travelStart) / (T.earthArrive - T.travelStart));
    const e = easeInOut(u);
    viewDirection(t, H);
    if (u < 1) {
      D.copy(W).sub(earthPosition(T.travelStart, D.clone())).normalize();
      q.setFromUnitVectors(D, H);
      D.applyQuaternion(qi.identity().slerp(q, smoothstep(0.15, 1, e))).normalize();
    } else {
      D.copy(H);
    }

    pos.copy(E).addScaledVector(D, 1 + altitude);
    target.set(0, 0, 0).lerp(E, smoothstep(0, 0.3, e));
    up.copy(worldUp).lerp(EARTH_NORTH, smoothstep(0.35, 1, e)).normalize();
  };

  return { startDays, spinPhase, earthPosition, earthSpin, camera };
}
