let cached: boolean | null = null;

/** True when this browser can draw 3D. The app works without it: the 3D scenes are simply skipped. */
export function hasWebGL(): boolean {
  if (cached !== null) return cached;
  try {
    const c = document.createElement('canvas');
    cached = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    cached = false;
  }
  return cached;
}
