import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Steps through items on a timer, for the moving parts of the page (skills, leadership, gallery). It runs on its own,
 * with no controls of its own (the leadership dots use `go`). It only waits while it is off screen or the tab is
 * hidden, so a visitor never arrives mid-way.
 * For visitors who ask for reduced motion it still steps, but the sections' CSS removes the movement (items simply
 * change). `tick` keeps counting; `index` is tick modulo count. The interval may be a function of the index.
 */
export function useAutoAdvance(count: number, intervalMs: number | ((index: number) => number)) {
  const ref = useRef<HTMLDivElement>(null);
  const [tick, setTick] = useState(0);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { setVisible(true); return; }
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const on = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  const running = visible && pageVisible && count > 1;
  const index = count ? tick % count : 0;
  const wait = typeof intervalMs === 'function' ? intervalMs(index) : intervalMs;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setTick((n) => n + 1), wait);
    return () => window.clearTimeout(t);
  }, [running, tick, wait]);

  // Jump to an item (the leadership dots). Changing `tick` restarts the single timer above, so the full interval
  // begins again from the chosen item and no second timer is ever started.
  const go = useCallback((i: number) => setTick((t) => t - (count ? t % count : 0) + i), [count]);

  return { tick, index, wait, running, go, bind: { ref } };
}
