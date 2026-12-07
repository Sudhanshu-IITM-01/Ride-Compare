import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCountUp } from '../lib/useCountUp';

const TICKER_CITIES = [
  { name: 'Bengaluru', count: 1284 },
  { name: 'Mumbai', count: 2140 },
  { name: 'Delhi NCR', count: 2495 },
  { name: 'Hyderabad', count: 1120 },
  { name: 'Chennai', count: 960 },
  { name: 'Pune', count: 845 },
  { name: 'Kolkata', count: 790 },
];

export function LiveTicker() {
  const prefersReducedMotion = useReducedMotion();
  const [cityIndex, setCityIndex] = useState(0);
  const [rides, setRides] = useState(TICKER_CITIES[0].count);
  const animatedCount = useCountUp(rides);

  useEffect(() => {
    if (prefersReducedMotion) return;

    let tick = 0;
    const interval = window.setInterval(() => {
      tick += 1;
      if (tick % 3 === 0) {
        const nextIdx = Math.floor(tick / 3) % TICKER_CITIES.length;
        setCityIndex(nextIdx);
        setRides(TICKER_CITIES[nextIdx].count);
      } else {
        const delta = Math.floor(Math.random() * 4) + 1;
        setRides((prev) => prev + delta);
      }
    }, 2500);

    return () => window.clearInterval(interval);
  }, [prefersReducedMotion]);

  const activeCity = TICKER_CITIES[cityIndex].name;

  return (
    <div
      className="inline-flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 py-1.5 pl-1.5 pr-3.5 text-[13px] text-[var(--text-secondary)] shadow-[0_10px_24px_-18px_rgba(60,45,20,0.4)] backdrop-blur-md"
      aria-live="off"
    >
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#14161B] px-2 py-1 text-[10.5px] font-bold tracking-[0.1em] text-white">
        <span className="relative flex h-2 w-2" aria-hidden="true">
          {!prefersReducedMotion && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-75" />
          )}
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
        </span>
        LIVE
      </span>
      <span className="tabular-nums">
        <strong className="font-semibold text-[var(--text-primary)]">
          {animatedCount.toLocaleString('en-US')}
        </strong>{' '}
        rides compared in{' '}
        <span className="relative inline-grid overflow-hidden align-bottom">
          {TICKER_CITIES.map((c) => (
            <span
              key={c.name}
              aria-hidden="true"
              className="invisible col-start-1 row-start-1 font-semibold"
            >
              {c.name}
            </span>
          ))}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={activeCity}
              initial={
                prefersReducedMotion ? false : { y: '100%', opacity: 0 }
              }
              animate={{ y: '0%', opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { y: '-100%', opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="col-start-1 row-start-1 inline-block font-semibold text-[var(--text-primary)]"
            >
              {activeCity}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>
    </div>
  );
}
