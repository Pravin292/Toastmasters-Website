import { CAMPUS, FADE_IN, centre, mercator } from './route';

export interface Level {
  z: number;
  src: string;
  /** Top-left of the image and its size, in web-map pixels at zoom z. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LevelSet {
  imagery: { name: string; credit: string; licence: string };
  levels: Level[];
}

export const LEVELS_URL = '/assets/geo/levels.json';

let manifest: Promise<LevelSet> | null = null;
export const loadManifest = () => (manifest ??= fetch(LEVELS_URL).then((r) => r.json() as Promise<LevelSet>));

const images = new Map<string, HTMLImageElement>();

/** Loads (and decodes, off the main thread where supported) one level's image. Cached for the session. */
export function loadLevelImage(src: string): Promise<HTMLImageElement> {
  const cached = images.get(src);
  if (cached?.complete && cached.naturalWidth) return Promise.resolve(cached);
  const img = cached ?? new Image();
  img.decoding = 'async';
  if (!cached) {
    img.src = src;
    images.set(src, img);
  }
  return img.decode().then(() => img);
}

export const levelImage = (src: string) => {
  const img = images.get(src);
  return img && img.complete && img.naturalWidth ? img : null;
};

const campus = mercator(CAMPUS.lat, CAMPUS.lon);
const c = { x: 0, y: 0 };
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export interface DrawOptions {
  /** 0..1: how strongly to show the campus marker. */
  marker?: number;
}

/**
 * Draws the satellite view at zoom Z into a canvas of CSS size w×h (the context is already scaled for the pixel
 * ratio). Each level fades in just before its own zoom and is drawn over the coarser ones.
 */
export function drawSatellite(ctx: CanvasRenderingContext2D, set: LevelSet, Z: number, w: number, h: number, opts: DrawOptions = {}) {
  centre(Z, c);
  const world = 256 * Math.pow(2, Z);
  ctx.fillStyle = '#05070b';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Skip levels that a fully opaque finer level already covers.
  let first = 0;
  set.levels.forEach((l, i) => {
    if (i > 0 && Z >= l.z && levelImage(l.src)) first = i;
  });

  for (let i = first; i < set.levels.length; i++) {
    const l = set.levels[i];
    if (Z < l.z - FADE_IN) break;
    const img = levelImage(l.src);
    if (!img) continue;
    const alpha = i === first ? 1 : smooth((Z - (l.z - FADE_IN)) / FADE_IN);
    if (alpha <= 0) continue;
    const span = Math.pow(2, l.z) * 256;
    const dx = (l.x / span - c.x) * world + w / 2;
    const dy = (l.y / span - c.y) * world + h / 2;
    const k = world / span;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, dx, dy, l.w * k, l.h * k);
  }
  ctx.globalAlpha = 1;

  const m = opts.marker ?? 0;
  if (m > 0) {
    const px = (campus.x - c.x) * world + w / 2;
    const py = (campus.y - c.y) * world + h / 2;
    ctx.save();
    ctx.globalAlpha = m;
    ctx.strokeStyle = 'rgba(251,249,244,0.95)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = m * 0.5;
    ctx.beginPath();
    ctx.arc(px, py, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = m;
    ctx.fillStyle = '#fbf9f4';
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Size a canvas to its box at the device pixel ratio (capped at 2) and return a context in CSS pixels. */
export function fitCanvas(canvas: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const { width, height } = canvas.getBoundingClientRect();
  const W = Math.max(1, Math.round(width * dpr));
  const H = Math.max(1, Math.round(height * dpr));
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d', { alpha: false })!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}
