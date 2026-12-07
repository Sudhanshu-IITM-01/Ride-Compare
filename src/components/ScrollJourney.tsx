import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'framer-motion';
import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCw,
} from 'lucide-react';
import { CITIES } from '../lib/providers';
import { CityAccordionShowcase } from './CityAccordionShowcase';
import { StoryVisualStage } from './StoryVisualStage';

interface ScrollJourneyProps {
  cityId: string;
  pickup: string;
  drop: string;
  onSelectCity: (cityId: string) => void;
  onApplyPreset: (pickup: string, drop: string) => void;
  onJumpToCalculator: () => void;
  children: ReactNode;
}

function buildScaledRoadPath(w: number, h: number): string {
  const sx = (pct: number) => (pct * w).toFixed(1);
  const sy = (pct: number) => (pct * h).toFixed(1);
  return [
    `M ${sx(0.54)} ${sy(0.018)}`,
    `C ${sx(0.54)} ${sy(0.095)}, ${sx(0.5825)} ${sy(0.135)}, ${sx(0.555)} ${sy(0.215)}`,
    `C ${sx(0.5275)} ${sy(0.295)}, ${sx(0.5775)} ${sy(0.375)}, ${sx(0.5425)} ${sy(0.455)}`,
    `C ${sx(0.5075)} ${sy(0.535)}, ${sx(0.5775)} ${sy(0.605)}, ${sx(0.5375)} ${sy(0.675)}`,
    `C ${sx(0.5075)} ${sy(0.73)}, ${sx(0.5)} ${sy(0.785)}, ${sx(0.5)} ${sy(0.845)}`,
    `L ${sx(0.5)} ${sy(0.982)}`,
  ].join(' ');
}

const VEHICLE_WIDTH = 72;
const VEHICLE_HEIGHT = 48;

const STORY_CHAPTERS = [
  { id: 'how-it-works', short: '01 · Route' },
  { id: 'providers', short: '02 · 6 Apps' },
  { id: 'cities', short: '03 · 7 Cities' },
  { id: 'story-handoff', short: '04 · Compare' },
];

const ROAD_MILESTONES = [
  { label: '01', xPct: 54.5, yPct: 7.5, threshold: 0.04 },
  { label: '02', xPct: 55.2, yPct: 24.5, threshold: 0.24 },
  { label: '03', xPct: 53.8, yPct: 43.5, threshold: 0.44 },
  { label: '04', xPct: 54.0, yPct: 63.5, threshold: 0.64 },
];

interface JourneyStep {
  id: string;
  numeral: string;
  tag: string;
  title: string;
  description: string;
  formulaTitle: string;
  formulaBody: string;
  highlights?: string[];
  cities?: typeof CITIES;
  isFinale?: boolean;
}

const MARQUEE_ITEMS = [
  'UBER GO & PREMIER',
  'OLA MINI & AUTO',
  'RAPIDO BIKE & AUTO',
  'NAMMA YATRI NO-SURGE',
  'INDRIVE NEGOTIATED',
  'BLUSMART FIXED EV',
  '7 INDIAN METROS',
  'DETERMINISTIC FORMULA',
];

const JOURNEY_STEPS: JourneyStep[] = [
  {
    id: 'how-it-works',
    numeral: '01',
    tag: 'Chapter 01 · One search',
    title: 'Enter pickup & drop once instead of checking 6 apps',
    description:
      'Skip hopping between Uber, Ola, Rapido, Namma Yatri, inDrive, and BluSmart. Enter your route once or pick a preset commute to calculate exact trip distance and time locally.',
    formulaTitle: 'Route derivation formula',
    formulaBody:
      'deriveTrip(pickup, drop) normalizes strings, computes a deterministic hash seed, and derives 2.0–21.9 km distance plus realistic urban traffic duration.',
    highlights: ['Zero login required', 'Instant deterministic route'],
  },
  {
    id: 'providers',
    numeral: '02',
    tag: 'Chapter 02 · 6 apps, 9 ride tiers',
    title: 'Spot surge markups and zero-surge autos immediately',
    description:
      'Toggle Peak Rush on the right stage to watch fixed-rate autos and EVs beat surged cabs by over ₹100 on the same street.',
    formulaTitle: 'Fare & surge calculation',
    formulaBody:
      'Fare = round5((baseFare + distanceKm * perKmRate + durationMin * perMinRate) * cityFactor * surge). Namma Yatri & BluSmart stay locked at 1.0×.',
    highlights: ['Bike, Auto & Cab tiers', 'Peak-surge simulator'],
  },
  {
    id: 'cities',
    numeral: '03',
    tag: 'Chapter 03 · 7 Indian metros',
    title: 'Tuned for every city’s real multiplier',
    description:
      'Local multipliers calibrate base fares from Kolkata (0.90×) to Mumbai (1.15×). Click any city to update both the Story Radar and Hero Phone live.',
    formulaTitle: 'City multiplier table',
    formulaBody:
      'Mumbai 1.15× · Bengaluru 1.10× · Delhi NCR 1.05× · Hyderabad 1.00× · Chennai 0.95× · Pune 0.95× · Kolkata 0.90× — zero external API latency.',
    cities: CITIES,
  },
  {
    id: 'story-handoff',
    numeral: '04',
    tag: 'Chapter 04 · Ready to ride',
    title: 'Compare all 9 fares and jump straight to book',
    description:
      'Lock the cheapest option or fastest pickup ETA, then open the provider’s own app or scroll right back up the road anytime.',
    formulaTitle: 'Provider redirect transparency',
    formulaBody:
      'RideCompare never scrapes private APIs or charges booking fees. Book buttons open m.uber.com, olacabs, rapido.bike, nammayatri.in, indrive.com, or blusmart.com directly.',
    highlights: ['Lowest fare highlighted', 'Deep links to providers'],
    isFinale: true,
  },
];

export function EditorialBikeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 64"
      className={
        className ??
        'h-12 w-[72px] drop-shadow-[0_6px_12px_rgba(20,22,27,0.28)]'
      }
      fill="none"
      aria-hidden="true"
    >
      {/* Subtle dust puffs behind rear wheel (inspired by reference) */}
      <path
        d="M12 24 C6 20, 4 25, 9 28 C4 30, 5 35, 11 34 C6 37, 8 42, 14 39"
        fill="#FFFFFF"
        fillOpacity="0.88"
        stroke="#14161B"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Chunky rear tire & cream hub */}
      <rect
        x="12"
        y="25"
        width="22"
        height="14"
        rx="7"
        fill="#14161B"
      />
      <rect
        x="16"
        y="29"
        width="12"
        height="6"
        rx="3"
        fill="#F4F0E8"
        fillOpacity="0.35"
      />

      {/* Chunky front tire */}
      <rect
        x="62"
        y="25.5"
        width="23"
        height="13"
        rx="6.5"
        fill="#14161B"
      />
      <rect
        x="67"
        y="29.5"
        width="12"
        height="5"
        rx="2.5"
        fill="#F4F0E8"
        fillOpacity="0.35"
      />

      {/* White exhaust muffler on lower flank */}
      <rect
        x="18"
        y="38.5"
        width="28"
        height="6.5"
        rx="3.2"
        fill="#F8F5EE"
        stroke="#14161B"
        strokeWidth="1.6"
      />
      <rect x="14" y="40" width="5" height="3.5" rx="1.5" fill="#14161B" />

      {/* Rear olive fender + red tail lamp + rack */}
      <rect
        x="13"
        y="24"
        width="15"
        height="16"
        rx="5"
        fill="#5C8244"
        stroke="#14161B"
        strokeWidth="1.6"
      />
      <rect
        x="11.5"
        y="29.5"
        width="3.5"
        height="5"
        rx="1.5"
        fill="#D9483B"
        stroke="#14161B"
        strokeWidth="1"
      />

      {/* Red solo saddle */}
      <rect
        x="24"
        y="24.5"
        width="16"
        height="15"
        rx="6"
        fill="#C94A38"
        stroke="#14161B"
        strokeWidth="1.6"
      />

      {/* Front olive fender & red fork gaiters */}
      <rect
        x="66"
        y="25"
        width="16"
        height="14"
        rx="6"
        fill="#5C8244"
        stroke="#14161B"
        strokeWidth="1.6"
      />
      <rect x="65" y="21" width="5" height="4" rx="1" fill="#C94A38" stroke="#14161B" strokeWidth="1" />
      <rect x="65" y="39" width="5" height="4" rx="1" fill="#C94A38" stroke="#14161B" strokeWidth="1" />

      {/* Headlight housing + warm amber beam */}
      <path d="M84 28 L94 23 L94 41 L84 36 Z" fill="#FDEFC8" fillOpacity="0.65" />
      <rect
        x="76"
        y="26.5"
        width="8"
        height="11"
        rx="4"
        fill="#14161B"
      />
      <rect x="81.5" y="28.5" width="3" height="7" rx="1.5" fill="#F6B51E" />

      {/* Olive teardrop fuel tank + amber emblem */}
      <path
        d="M44 22 C54 20, 64 23, 66 32 C64 41, 54 44, 44 42 C40 37, 40 27, 44 22 Z"
        fill="#5C8244"
        stroke="#14161B"
        strokeWidth="1.8"
      />
      <circle cx="57" cy="32" r="2.6" fill="#F6B51E" stroke="#14161B" strokeWidth="1.1" />

      {/* Wide dark handlebars + orange riding gloves */}
      <path
        d="M64 13 C67 22, 67 42, 64 51"
        stroke="#14161B"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="64.5" cy="14" r="3.6" fill="#F28B30" stroke="#14161B" strokeWidth="1.4" />
      <circle cx="64.5" cy="50" r="3.6" fill="#F28B30" stroke="#14161B" strokeWidth="1.4" />

      {/* Rider legs in blue denim jeans */}
      <path
        d="M35 23 C43 17, 52 18, 56 24 L48 28 C44 25, 38 25, 35 28 Z"
        fill="#1DA1DB"
        stroke="#14161B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M35 41 C43 47, 52 46, 56 40 L48 36 C44 39, 38 39, 35 36 Z"
        fill="#1DA1DB"
        stroke="#14161B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* High-top sneakers peeking near footpegs */}
      <rect x="44" y="13.5" width="7" height="4.5" rx="2" fill="#14161B" />
      <rect x="44" y="46" width="7" height="4.5" rx="2" fill="#14161B" />

      {/* Rider sleeves & olive bomber jacket */}
      <path
        d="M42 20 C50 16, 58 15, 63 15 L62 21 C56 22, 50 23, 46 25 Z"
        fill="#5C8244"
        stroke="#14161B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M42 44 C50 48, 58 49, 63 49 L62 43 C56 42, 50 41, 46 39 Z"
        fill="#5C8244"
        stroke="#14161B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <ellipse
        cx="41"
        cy="32"
        rx="12.5"
        ry="12"
        fill="#5C8244"
        stroke="#14161B"
        strokeWidth="1.8"
      />
      {/* Jacket ribbed collar */}
      <ellipse
        cx="46"
        cy="32"
        rx="6.5"
        ry="7"
        fill="#3F5B2D"
        stroke="#14161B"
        strokeWidth="1.4"
      />

      {/* Rider face profile + retro black helmet with marigold decal & goggles */}
      <circle cx="51" cy="32" r="8.2" fill="#F2994A" stroke="#14161B" strokeWidth="1.4" />
      <path
        d="M41 32 C41 24.5, 48 21, 55 24 C51 27, 51 37, 55 40 C48 43, 41 39.5, 41 32 Z"
        fill="#14161B"
      />
      {/* Helmet marigold peace/stripe detail */}
      <circle cx="46.5" cy="32" r="3.4" fill="#F6B51E" />
      <path d="M44.5 32 H48.5 M46.5 30 V34" stroke="#14161B" strokeWidth="1.1" />
      {/* Retro white-rimmed goggles on brow */}
      <rect
        x="52"
        y="25.5"
        width="4.2"
        height="5.2"
        rx="2"
        fill="#FFFFFF"
        stroke="#14161B"
        strokeWidth="1.3"
      />
      <rect
        x="52"
        y="33.3"
        width="4.2"
        height="5.2"
        rx="2"
        fill="#FFFFFF"
        stroke="#14161B"
        strokeWidth="1.3"
      />
    </svg>
  );
}

export function ScrollJourney({
  cityId,
  pickup,
  drop,
  onSelectCity,
  onApplyPreset,
  onJumpToCalculator,
  children,
}: ScrollJourneyProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const pathContainerRef = useRef<HTMLDivElement | null>(null);
  const storySectionRef = useRef<HTMLElement | null>(null);
  const roadPathRef = useRef<SVGPathElement | null>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [activeChapter, setActiveChapter] = useState(0);
  const [goingUp, setGoingUp] = useState(false);
  const [routePct, setRoutePct] = useState(0);
  const [isPlayingStory, setIsPlayingStory] = useState(false);
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});
  const [svgSize, setSvgSize] = useState({ width: 1080, height: 2200 });
  const [trailTotalLen, setTrailTotalLen] = useState(2200);

  const onJumpToCalculatorRef = useRef(onJumpToCalculator);
  useEffect(() => {
    onJumpToCalculatorRef.current = onJumpToCalculator;
  }, [onJumpToCalculator]);

  const scaledRoadPath = buildScaledRoadPath(svgSize.width, svgSize.height);

  const toggleFlipCard = (idx: number) => {
    setFlippedCards((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const metricsRef = useRef({
    width: 1080,
    height: 2200,
    totalLength: 2200,
  });

  const metricsSignal = useMotionValue(0);

  const { scrollYProgress } = useScroll({
    target: pathContainerRef,
    offset: ['start center', 'end center'],
  });

  const { scrollYProgress: storyScrollProgress } = useScroll({
    target: storySectionRef,
    offset: ['start center', 'end center'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    mass: 0.4,
  });

  const storyFill = useSpring(storyScrollProgress, {
    stiffness: 240,
    damping: 32,
    mass: 0.35,
  });

  const trailDashOffset = useTransform([smoothProgress, metricsSignal], ([p]) => {
    const progress = prefersReducedMotion
      ? 1
      : Math.min(1, Math.max(0, Number(p)));
    return metricsRef.current.totalLength * (1 - progress);
  });
  const storyFillScale = useTransform(storyFill, (v) =>
    prefersReducedMotion ? 1 : v
  );

  const scrollVelocity = useVelocity(smoothProgress);

  useMotionValueEvent(scrollVelocity, 'change', (v) => {
    if (v < -0.015) {
      setGoingUp(true);
    } else if (v > 0.015) {
      setGoingUp(false);
    }
  });

  useMotionValueEvent(smoothProgress, 'change', (p) => {
    const pct = Math.min(100, Math.max(0, Math.round(p * 100)));
    setRoutePct((prev) => (prev === pct ? prev : pct));
    if (p <= 0.008) {
      setGoingUp(false);
    }
  });

  const jumpToChapter = useCallback(
    (chapterIndex: number) => {
      const clamped = Math.min(Math.max(chapterIndex, 0), JOURNEY_STEPS.length - 1);
      setActiveChapter(clamped);
      const targetEl = stepRefs.current[clamped];
      targetEl?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    },
    [prefersReducedMotion]
  );

  // Guided auto-play story tour: walks chapters 1..4 then lands on the Fare Calculator
  useEffect(() => {
    if (!isPlayingStory || prefersReducedMotion) return;

    const timer = window.setTimeout(() => {
      if (activeChapter < JOURNEY_STEPS.length - 1) {
        const next = activeChapter + 1;
        setActiveChapter(next);
        stepRefs.current[next]?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      } else {
        setIsPlayingStory(false);
        onJumpToCalculatorRef.current();
        window.setTimeout(() => {
          document.getElementById('pickup-input')?.focus({ preventScroll: true });
        }, 550);
      }
    }, 2800);

    return () => window.clearTimeout(timer);
  }, [isPlayingStory, activeChapter, prefersReducedMotion]);

  useEffect(() => {
    const targets: { el: Element; idx: number }[] = [];
    stepRefs.current.forEach((el, idx) => {
      if (el) targets.push({ el, idx });
    });
    if (targets.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const match = targets.find((t) => t.el === entry.target);
            if (match) setActiveChapter(match.idx);
          }
        }
      },
      { rootMargin: '-32% 0px -42% 0px', threshold: 0.05 }
    );

    targets.forEach((t) => io.observe(t.el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const container = pathContainerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      setSvgSize((prev) =>
        prev.width === w && prev.height === h ? prev : { width: w, height: h }
      );
    };

    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const path = roadPathRef.current;
    if (!path) return;
    const totalLength = path.getTotalLength() || 2200;
    metricsRef.current = {
      width: svgSize.width,
      height: svgSize.height,
      totalLength,
    };
    setTrailTotalLen(totalLength);
    metricsSignal.set(metricsSignal.get() + 1);
  }, [scaledRoadPath, svgSize.width, svgSize.height, metricsSignal]);

  const computePose = (rawProgress: number) => {
    const path = roadPathRef.current;
    const { width, height, totalLength } = metricsRef.current;

    if (!path || totalLength <= 0) {
      return {
        x: width * 0.54 - VEHICLE_WIDTH / 2,
        y: height * 0.018 - VEHICLE_HEIGHT / 2,
        rotate: 90,
      };
    }

    const progress = prefersReducedMotion
      ? 0
      : Math.min(1, Math.max(0, rawProgress));
    const distance = progress * totalLength;
    const point = path.getPointAtLength(distance);

    const prevPoint = path.getPointAtLength(Math.max(0, distance - 4));
    const nextPoint = path.getPointAtLength(Math.min(totalLength, distance + 4));

    const dx = nextPoint.x - prevPoint.x;
    const dy = nextPoint.y - prevPoint.y;
    const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);

    return {
      x: point.x - VEHICLE_WIDTH / 2,
      y: point.y - VEHICLE_HEIGHT / 2,
      rotate: Number.isFinite(angleDeg) ? angleDeg : 90,
    };
  };

  const x = useTransform([smoothProgress, metricsSignal], ([p]) =>
    computePose(Number(p)).x
  );
  const y = useTransform([smoothProgress, metricsSignal], ([p]) =>
    computePose(Number(p)).y
  );
  const rotate = useTransform([smoothProgress, metricsSignal], ([p]) =>
    computePose(Number(p)).rotate
  );

  const togglePlayStory = () => {
    if (isPlayingStory) {
      setIsPlayingStory(false);
      return;
    }
    if (activeChapter >= JOURNEY_STEPS.length - 1) {
      jumpToChapter(0);
    } else {
      jumpToChapter(activeChapter);
    }
    setIsPlayingStory(true);
  };

  return (
    <div className="relative overflow-x-clip bg-[var(--bg-page)]">
      {/* Bold Provider Ticker Marquee */}
      <div
        aria-hidden="true"
        className="overflow-hidden border-b border-[#2A2D36] bg-[#14161B] py-2.5 text-[11px] font-bold tracking-[0.2em] text-[#F8F5EE]"
      >
        <div className="rc-marquee-track">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center">
              {MARQUEE_ITEMS.map((item) => (
                <span key={`${dup}-${item}`} className="flex items-center">
                  <span className="px-4 whitespace-nowrap">{item}</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F6B51E]" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div
        ref={pathContainerRef}
        className="relative mx-auto max-w-[1080px]"
      >
        {/* Full-height winding dashed road + yellow trail + milestones + turnaround bike */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
        >
          <svg
            viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
            className="h-full w-full"
            fill="none"
          >
            <path
              ref={roadPathRef}
              d={scaledRoadPath}
              stroke="var(--text-primary)"
              strokeOpacity="0.22"
              strokeWidth="2.5"
              strokeDasharray="6 8"
              strokeLinecap="round"
            />
            <motion.path
              d={scaledRoadPath}
              stroke="#F6B51E"
              strokeOpacity="0.95"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={trailTotalLen}
              style={{ strokeDashoffset: trailDashOffset }}
            />
          </svg>

          {/* Lit chapter waypoints along the central corridor */}
          <div className="hidden md:block">
            {ROAD_MILESTONES.map((ms) => {
              const reached = routePct / 100 >= ms.threshold;
              return (
                <span
                  key={ms.label}
                  style={{ left: `${ms.xPct}%`, top: `${ms.yPct}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 grid h-6 w-6 place-items-center rounded-full border text-[10px] font-bold transition-all duration-300 ${
                    reached
                      ? 'border-[#14161B] bg-[#F6B51E] text-[#14161B] shadow-[0_0_0_5px_rgba(246,181,30,0.22)] scale-110'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {ms.label}
                </span>
              );
            })}
          </div>

          {/* Scroll-linked 2-wheeler riding along the road and turning around on scroll-up */}
          <motion.div
            style={{
              x,
              y,
              rotate,
              width: VEHICLE_WIDTH,
              height: VEHICLE_HEIGHT,
            }}
            className="absolute top-0 left-0 z-10 flex items-center justify-center will-change-transform"
          >
            <motion.div
              animate={{ scaleX: goingUp && !prefersReducedMotion ? -1 : 1 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 360, damping: 28 }
              }
            >
              <EditorialBikeIcon />
            </motion.div>
            <AnimatePresence>
              {goingUp && !prefersReducedMotion && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  style={{ rotate: -90 }}
                  className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 rounded-full bg-[#14161B] px-1.5 py-0.5 text-[9px] font-bold whitespace-nowrap text-[#F6B51E] shadow-sm"
                >
                  <ArrowUp className="inline h-2.5 w-2.5" aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Story Mode section: sticky clickable chapter bar + guided tour + spotlight cards + sticky visual */}
        <section
          ref={storySectionRef}
          id="how-it-works"
          aria-label="RideCompare Story Mode"
          className="relative z-10 scroll-mt-28 px-4 pt-10 pb-12 sm:px-8 sm:pt-14 sm:pb-16"
        >
          {/* Sticky Story Bar: Chapters + Prev/Play/Next + Direction Telemetry */}
          <div className="sticky top-[82px] z-20 mx-auto mb-10 max-w-[820px]">
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-glass)] p-2 backdrop-blur-xl shadow-[0_14px_34px_-20px_rgba(60,45,20,0.42)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label="Story chapters"
                  className="grid flex-1 min-w-[240px] grid-cols-4 gap-1"
                >
                  {STORY_CHAPTERS.map((chap, idx) => {
                    const isActive = activeChapter === idx;
                    return (
                      <button
                        key={chap.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => {
                          setIsPlayingStory(false);
                          jumpToChapter(idx);
                        }}
                        className={`relative rounded-xl px-2 py-2 text-center text-[11px] sm:text-xs font-semibold transition-colors ${
                          isActive
                            ? 'bg-[#14161B] text-white shadow-sm'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]'
                        }`}
                      >
                        <span className="truncate block">{chap.short}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Tour playback + direction controls */}
                <div className="flex items-center gap-1.5">
                  <span
                    className={`hidden sm:inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold tabular-nums transition-colors ${
                      goingUp
                        ? 'bg-[#FDEFC8] text-[#14161B]'
                        : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {goingUp ? (
                      <>
                        <ArrowUp className="h-3 w-3" aria-hidden="true" />
                        Riding up
                      </>
                    ) : (
                      <span>{routePct}% route</span>
                    )}
                  </span>

                  <button
                    type="button"
                    aria-label="Previous chapter"
                    disabled={activeChapter === 0}
                    onClick={() => {
                      setIsPlayingStory(false);
                      jumpToChapter(activeChapter - 1);
                    }}
                    className="grid h-8 w-8 place-items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] disabled:opacity-35 hover:border-[#F6B51E] transition-colors"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  {!prefersReducedMotion && (
                    <button
                      type="button"
                      onClick={togglePlayStory}
                      aria-pressed={isPlayingStory}
                      className={`inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold transition-colors ${
                        isPlayingStory
                          ? 'bg-[#F6B51E] text-[#14161B]'
                          : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[#F6B51E]'
                      }`}
                    >
                      {isPlayingStory ? (
                        <>
                          <Pause className="h-3 w-3" aria-hidden="true" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3" aria-hidden="true" />
                          Play
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label="Next chapter"
                    disabled={activeChapter >= JOURNEY_STEPS.length - 1}
                    onClick={() => {
                      setIsPlayingStory(false);
                      jumpToChapter(activeChapter + 1);
                    }}
                    className="grid h-8 w-8 place-items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] disabled:opacity-35 hover:border-[#F6B51E] transition-colors"
                  >
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                <motion.div
                  className="h-full origin-left rounded-full bg-[#F6B51E]"
                  style={{
                    scaleX: storyFillScale,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Two-column scrollytelling split: left spotlight chapters + right sticky interactive stage */}
          <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-12 md:gap-6">
            <div className="space-y-8 md:col-span-6 md:space-y-24">
              {JOURNEY_STEPS.map((step, idx) => {
                const isSpotlight = activeChapter === idx;
                const isFlipped = Boolean(flippedCards[idx]);
                return (
                  <div
                    key={step.id}
                    id={
                      step.id === 'cities'
                        ? 'cities'
                        : step.id === 'providers'
                          ? 'providers'
                          : step.id === 'story-handoff'
                            ? 'story-handoff'
                            : undefined
                    }
                    ref={(el) => {
                      stepRefs.current[idx] = el;
                    }}
                    onClick={() => {
                      setIsPlayingStory(false);
                      jumpToChapter(idx);
                    }}
                    className={`relative scroll-mt-[158px] cursor-pointer overflow-hidden rounded-2xl border p-5 sm:p-6 transition-all duration-300 ${
                      isFlipped
                        ? 'border-[#F6B51E] bg-[#14161B] text-[#F8F5EE] shadow-[0_24px_50px_-24px_rgba(20,22,27,0.65)]'
                        : isSpotlight
                          ? 'border-[#F6B51E] bg-[var(--bg-surface)] opacity-100 shadow-[0_24px_50px_-24px_rgba(246,181,30,0.4)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] opacity-60 hover:opacity-90 shadow-[0_14px_30px_-24px_rgba(60,45,20,0.3)] md:scale-[0.985]'
                    }`}
                  >
                    {/* Subtle Giant Watermark Chapter Number */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none select-none font-display absolute right-4 top-2 text-5xl sm:text-6xl font-extrabold leading-none tracking-tight ${
                        isFlipped
                          ? 'text-[#F6B51E] opacity-15'
                          : 'text-[var(--text-primary)] opacity-[0.07]'
                      }`}
                    >
                      {step.numeral}
                    </span>

                    <div className="relative z-10 flex items-center justify-between gap-2 pr-12">
                      <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[#14161B]">
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSpotlight ? 'bg-[#F6B51E]' : 'bg-[#14161B]'
                          }`}
                        />
                        {step.tag}
                      </span>
                      {isSpotlight && !isFlipped && (
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#C28508]">
                          Active chapter
                        </span>
                      )}
                    </div>

                    {isFlipped ? (
                      <div className="relative z-10 mt-3 space-y-2.5">
                        <h2 className="font-display text-lg sm:text-xl font-bold text-[#F6B51E]">
                          {step.formulaTitle}
                        </h2>
                        <p className="text-sm leading-relaxed text-[#E2E5EE]">
                          {step.formulaBody}
                        </p>
                      </div>
                    ) : (
                      <div className="relative z-10">
                        <h2 className="font-display mt-3 text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                          {step.title}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {step.description}
                        </p>

                        {step.highlights && (
                          <div className="mt-3.5 flex flex-wrap gap-1.5">
                            {step.highlights.map((item) => (
                              <span
                                key={item}
                                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                              >
                                {item}
                              </span>
                            ))}
                          </div>
                        )}

                        {step.cities && (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {step.cities.map((city) => {
                              const isCityActive = city.id === cityId;
                              return (
                                <button
                                  key={city.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectCity(city.id);
                                  }}
                                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                                    isCityActive
                                      ? 'border-[#14161B] bg-[#FDEFC8] text-[#14161B] font-semibold'
                                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] hover:border-[#F6B51E]'
                                  }`}
                                >
                                  {city.name} · {city.factor.toFixed(2)}×
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {step.isFinale && (
                          <div className="mt-4">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsPlayingStory(false);
                                onJumpToCalculator();
                              }}
                              className="rounded-xl bg-[#FFB238] px-4 py-2 text-xs font-bold text-[#14161B] hover:brightness-105 transition-[filter]"
                            >
                              Open fare estimator
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Card Flip Micro-interaction Toggle */}
                    <div className="relative z-10 mt-4 flex items-center justify-between border-t border-black/10 pt-2.5 dark:border-white/10">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFlipCard(idx);
                        }}
                        aria-pressed={isFlipped}
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold transition-colors ${
                          isFlipped
                            ? 'text-[#F6B51E] hover:text-white'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <RotateCw className="h-3 w-3" aria-hidden="true" />
                        {isFlipped ? 'Flip back to story' : 'Tap to flip · Under the hood'}
                      </button>
                    </div>

                    {/* Mobile inline story stage */}
                    <div className="mt-4 md:hidden">
                      <StoryVisualStage
                        chapterIndex={idx}
                        cityId={cityId}
                        pickup={pickup}
                        drop={drop}
                        onSelectCity={onSelectCity}
                        onApplyPreset={onApplyPreset}
                        onJumpToCalculator={onJumpToCalculator}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop sticky story stage synced to active chapter */}
            <div className="hidden md:block md:col-span-5 md:col-start-8 md:sticky md:top-[162px]">
              <StoryVisualStage
                chapterIndex={activeChapter}
                cityId={cityId}
                pickup={pickup}
                drop={drop}
                onSelectCity={onSelectCity}
                onApplyPreset={onApplyPreset}
                onJumpToCalculator={onJumpToCalculator}
              />
            </div>
          </div>
        </section>

        {/* 7-City Interactive Accordion Explorer Band */}
        <div className="relative z-10">
          <CityAccordionShowcase
            cityId={cityId}
            onSelectCityAndRoute={(nextCityId, nextPickup, nextDrop) => {
              onSelectCity(nextCityId);
              if (nextPickup || nextDrop) {
                onApplyPreset(nextPickup, nextDrop);
              }
            }}
          />
        </div>

        {/* Fare calculator + ranked results area connected at the end of the route */}
        <div className="relative z-10">{children}</div>
      </div>
    </div>
  );
}
