/**
 * What this device can comfortably render. Review overrides in the URL:
 *   ?quality=low|medium|high   ?motion=reduce|full   ?webgl=0
 */
export type Quality = 'low' | 'medium' | 'high';

const param = (name: string) => {
  try {
    return new URLSearchParams(window.location.search).get(name);
  } catch {
    return null;
  }
};

export function motionOverride(): boolean | null {
  const m = param('motion');
  if (m === 'reduce') return true;
  if (m === 'full') return false;
  return null;
}

let webglCache: boolean | null = null;
export function hasWebGL(): boolean {
  if (param('webgl') === '0') return false;
  if (webglCache !== null) return webglCache;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    webglCache = !!gl;
    (gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webglCache = false;
  }
  return webglCache;
}

export function detectQuality(): Quality {
  const forced = param('quality');
  if (forced === 'low' || forced === 'medium' || forced === 'high') return forced;

  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory ?? 4;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  if (nav.connection?.saveData) return 'low';
  if (coarse && small) return cores >= 8 && memory >= 6 ? 'medium' : 'low';
  if (cores >= 8 && memory >= 8) return 'high';
  return 'medium';
}

/** Used to hide UI chrome when capturing the fallback still. */
export const isCapture = () => param('capture') === '1';
