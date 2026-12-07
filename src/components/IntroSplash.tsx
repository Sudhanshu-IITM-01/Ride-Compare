import { useEffect, useRef, useState } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';
import { EditorialBikeIcon } from './ScrollJourney';

export const SPLASH_HOLD_SEC = 1.1;
export const SPLASH_SHRINK_SEC = 0.72;
export const SPLASH_FADE_SEC = 0.35;
export const HERO_INTRO_START_SEC = SPLASH_HOLD_SEC + SPLASH_SHRINK_SEC * 0.55;

export function IntroSplash() {
  const prefersReducedMotion = useReducedMotion();
  const [done, setDone] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );

  const layerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const skip = Boolean(prefersReducedMotion) || isMobile;

  useEffect(() => {
    const layer = layerRef.current;
    const content = contentRef.current;
    if (!layer || !content || skip) return;

    let cancelled = false;
    let activeAnim: { stop: () => void } | null = null;

    const runSplash = async () => {
      await new Promise((resolve) =>
        window.setTimeout(resolve, SPLASH_HOLD_SEC * 1000)
      );
      if (cancelled) return;

      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      if (cancelled) return;

      const screenEl = document
        .querySelector('.rc-phone-screen')
        ?.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      if (
        screenEl &&
        screenEl.width > 0 &&
        screenEl.top >= 0 &&
        screenEl.bottom <= vh + 24
      ) {
        const inset = [
          Math.max(0, screenEl.top),
          Math.max(0, vw - screenEl.right),
          Math.max(0, vh - screenEl.bottom),
          Math.max(0, screenEl.left),
        ];
        const targetClip = `inset(${inset
          .map((v) => `${Math.round(v)}px`)
          .join(' ')} round ${Math.round(screenEl.width * 0.13)}px)`;

        animate(
          content,
          { transform: ['scale(1)', 'scale(0.42)'], opacity: 0 },
          { duration: SPLASH_SHRINK_SEC * 0.65, ease: [0.22, 1, 0.36, 1] }
        );
        activeAnim = animate(
          layer,
          { clipPath: ['inset(0px 0px 0px 0px round 0px)', targetClip] },
          { duration: SPLASH_SHRINK_SEC, ease: [0.76, 0, 0.24, 1] }
        );
        await activeAnim;
      }

      if (cancelled) return;
      activeAnim = animate(
        layer,
        { opacity: 0 },
        { duration: SPLASH_FADE_SEC, ease: 'easeOut' }
      );
      await activeAnim;

      if (!cancelled) setDone(true);
    };

    runSplash();
    return () => {
      cancelled = true;
      activeAnim?.stop();
    };
  }, [skip]);

  if (done || skip) return null;

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="rc-splash fixed inset-0 z-[70] grid place-items-center will-change-[clip-path,opacity]"
    >
      <div ref={contentRef} className="flex flex-col items-center">
        <motion.span
          initial={{ opacity: 0, scale: 0.65, rotate: -10 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 16, delay: 0.06 }}
          className="grid h-24 w-24 place-items-center rounded-[28px] bg-white shadow-[0_18px_30px_-14px_rgba(120,80,0,0.45)]"
        >
          <svg viewBox="0 0 24 24" className="h-14 w-14" fill="none">
            <path
              d="M12 4.8a6.4 6.4 0 0 0-1.6 12.6l3.1 2.4.4-2.6A6.4 6.4 0 0 0 12 4.8Z"
              fill="#14161B"
            />
            <circle cx="12" cy="11.2" r="2.3" fill="#F6B51E" />
          </svg>
        </motion.span>

        <motion.span
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="font-display mt-5 text-[42px] font-extrabold leading-none tracking-[-0.04em] text-[#14161B]"
        >
          RideCompare
        </motion.span>

        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.72 }}
          transition={{ duration: 0.45, delay: 0.32 }}
          className="mt-2 text-sm font-medium text-[#14161B]"
        >
          Every ride app. One honest price.
        </motion.span>

        <span className="rc-splash-road relative mt-11 h-0 w-52">
          <span className="rc-splash-bike absolute -top-[20px] left-0 -translate-x-1/2">
            <EditorialBikeIcon className="h-9 w-14" />
          </span>
        </span>
      </div>

      <button
        type="button"
        onClick={() => setDone(true)}
        className="absolute bottom-5 right-5 sm:bottom-7 sm:right-7 rounded-full border border-[#14161B]/20 bg-white/90 px-3.5 py-1.5 text-[11px] font-bold tracking-wider uppercase text-[#14161B] shadow-sm hover:bg-white transition-colors"
      >
        Skip intro
      </button>
    </div>
  );
}
