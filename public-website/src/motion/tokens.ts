/** The motion language, mirrored from tokens.css so GSAP, Motion and CSS share one set of curves and timings. */
export const ease = {
  /** Things arriving: reveals, menus. */
  settle: [0.22, 1, 0.36, 1] as const,
  /** Things travelling: the camera, page changes. */
  stage: [0.65, 0, 0.35, 1] as const,
  /** Things leaving. */
  exit: [0.55, 0, 1, 0.45] as const,
};

/** GSAP equivalents of the same curves. */
export const gsapEase = {
  settle: 'expo.out',
  stage: 'power3.inOut',
  exit: 'power3.in',
} as const;

export const duration = {
  press: 0.12,
  hover: 0.2,
  state: 0.32,
  reveal: 0.7,
  scene: 1.4,
} as const;
