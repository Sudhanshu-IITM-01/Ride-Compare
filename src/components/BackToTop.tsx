import { useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowUp, Calculator } from 'lucide-react';

export function BackToTop() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { scrollY, scrollYProgress } = useScroll();
  const [visible, setVisible] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);

  const ringProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    mass: 0.3,
  });
  const effectiveRingProgress = useTransform(ringProgress, (v) =>
    prefersReducedMotion ? 1 : v
  );

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const shouldShow = latest > 360;
    if (shouldShow !== visible) {
      setVisible(shouldShow);
    }
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const next = Math.min(100, Math.max(0, Math.round(latest * 100)));
    setScrollPct((prev) => (prev === next ? prev : next));
  });

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  const jumpToCalculator = () => {
    document.getElementById('fare-calculator')?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={
            prefersReducedMotion
              ? { opacity: 1 }
              : { opacity: 0, y: 14, scale: 0.92 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, y: 12, scale: 0.92 }
          }
          transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
          className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-30 flex items-center gap-2"
        >
          {scrollPct > 65 && (
            <button
              type="button"
              onClick={jumpToCalculator}
              aria-label="Jump to calculator"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-[0_14px_30px_-14px_rgba(20,22,27,0.35)] backdrop-blur-md hover:border-[#F6B51E] transition-colors"
            >
              <Calculator className="h-3.5 w-3.5 text-[#F6B51E]" aria-hidden="true" />
              Calculator
            </button>
          )}

          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            className="group flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 sm:pr-3.5 text-xs font-semibold text-[var(--text-primary)] shadow-[0_14px_32px_-12px_rgba(20,22,27,0.38)] backdrop-blur-md hover:border-[#F6B51E] focus-visible:outline-2 focus-visible:outline-[#F6B51E]"
          >
            <span className="relative grid h-9 w-9 place-items-center">
              <svg
                viewBox="0 0 40 40"
                className="absolute inset-0 h-full w-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="20"
                  cy="20"
                  r="17"
                  fill="none"
                  stroke="var(--border-strong)"
                  strokeWidth="2.5"
                />
                <motion.circle
                  cx="20"
                  cy="20"
                  r="17"
                  fill="none"
                  stroke="#F6B51E"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  style={{ pathLength: effectiveRingProgress }}
                />
              </svg>
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[#14161B] text-white transition-transform group-hover:-translate-y-0.5">
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </span>
            <span className="hidden sm:inline-flex items-baseline gap-1.5 font-display tracking-tight">
              <span>Back to top</span>
              <span className="text-[10.5px] text-[var(--text-secondary)] tabular-nums">
                {scrollPct}%
              </span>
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
