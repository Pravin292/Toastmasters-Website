import { loadLevelImage, loadManifest } from '../geo/satellite';

const S = '/assets/space/';

/** Everything the 3D Solar System needs before it can be shown. */
export const SPACE_TEXTURES = [
  'milky-way.jpg', 'sun.jpg', 'mercury.jpg', 'venus.jpg', 'earth-day.jpg', 'earth-night.jpg', 'earth-clouds.jpg',
  'moon.jpg', 'mars.jpg', 'jupiter.jpg', 'saturn.jpg', 'saturn-ring.png', 'uranus.jpg', 'neptune.jpg',
].map((f) => S + f);

function preloadImage(url: string) {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = img.onerror = () => resolve();
    img.src = url;
  });
}

export interface PreloadPlan {
  /** Must finish before the film can start (shown on the progress line). */
  critical: Promise<void>;
  /** The finer satellite levels: loaded during the space sequence, long before they are needed. */
  rest: Promise<void>;
}

/**
 * Loads assets in the order the film needs them and reports progress 0..1 over the critical set.
 * With WebGL the critical set is the space textures and the first two satellite levels; without it, only the
 * satellite levels matter.
 */
export function preload(withSpace: boolean, onProgress: (p: number) => void): PreloadPlan {
  let done = 0;
  const manifest = loadManifest();
  const critical = manifest.then(async (set) => {
    const firstLevels = set.levels.slice(0, withSpace ? 2 : 3).map((l) => l.src);
    const jobs = [...(withSpace ? SPACE_TEXTURES.map(preloadImage) : []), ...firstLevels.map((s) => loadLevelImage(s).then(() => undefined))];
    const total = jobs.length;
    await Promise.all(jobs.map((j) => j.then(() => onProgress(++done / total))));
  });
  const rest = Promise.all([manifest, critical]).then(([set]) =>
    set.levels.reduce<Promise<unknown>>((chain, l) => chain.then(() => loadLevelImage(l.src).catch(() => null)), Promise.resolve()),
  ).then(() => undefined);
  return { critical, rest };
}
