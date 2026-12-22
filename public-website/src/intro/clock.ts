/**
 * The intro clock: one number, the intro time in seconds, written by the GSAP timeline and read by every scene
 * each frame. Scenes never keep their own time, so skip, replay and reduced motion stay exact.
 */
export interface IntroClock {
  t: number;
}

export const createClock = (): IntroClock => ({ t: 0 });
