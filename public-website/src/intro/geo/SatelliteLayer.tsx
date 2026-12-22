import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { drawSatellite, fitCanvas, loadManifest, type LevelSet } from './satellite';

export interface SatelliteHandle {
  /** Draw the view at zoom Z with the campus marker at the given strength. */
  draw(Z: number, marker: number): void;
}

/** A full-size canvas showing the satellite zoom stack. Drawing is imperative: the caller decides when. */
export const SatelliteLayer = forwardRef<SatelliteHandle, { className?: string }>(function SatelliteLayer({ className }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const set = useRef<LevelSet | null>(null);
  const last = useRef({ Z: 5, marker: 0 });

  const draw = (Z: number, marker: number) => {
    last.current = { Z, marker };
    const el = canvas.current;
    if (!el || !set.current) return;
    const { ctx, width, height } = fitCanvas(el);
    drawSatellite(ctx, set.current, Z, width, height, { marker });
  };

  useImperativeHandle(ref, () => ({ draw }), []);

  useEffect(() => {
    let alive = true;
    loadManifest().then((s) => {
      if (!alive) return;
      set.current = s;
      draw(last.current.Z, last.current.marker);
    });
    const onResize = () => draw(last.current.Z, last.current.marker);
    window.addEventListener('resize', onResize);
    return () => {
      alive = false;
      window.removeEventListener('resize', onResize);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={canvas} className={className} aria-hidden="true" />;
});
