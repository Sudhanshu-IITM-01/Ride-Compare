import { ReactNode, useEffect, useRef } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { CITIES } from '../lib/providers';

interface ScrollJourneyProps {
  children: ReactNode;
}

const WINDING_ROAD_PATH =
  'M 400 18 C 400 95, 540 115, 540 195 C 540 285, 260 315, 260 415 C 260 515, 540 545, 540 635 C 540 725, 400 765, 400 845 L 400 982';

const VIEWBOX_W = 800;
const VIEWBOX_H = 1000;
const VEHICLE_WIDTH = 72;
const VEHICLE_HEIGHT = 48;

const JOURNEY_STEPS = [
  {
    id: 'how-it-works',
    align: 'left' as const,
    tag: 'Step 1 · One search',
    title: 'Enter pickup & drop once',
    description:
      'Skip opening six separate ride apps. Type your origin and destination once to derive a deterministic route distance and commute time.',
  },
  {
    id: 'providers',
    align: 'right' as const,
    tag: 'Step 2 · 6 apps, 9 ride tiers',
    title: 'Compare bikes, autos, and cabs side by side',
    description:
      'See Uber Go & Premier, Ola Mini & Auto, Rapido Bike & Auto, no-surge Namma Yatri Auto, negotiable inDrive Car, and fixed-rate BluSmart EV together.',
  },
  {
    id: 'cities',
    align: 'left' as const,
    tag: 'Step 3 · 7 Indian metros',
    title: 'Tuned for local city pricing',
    description:
      'City multipliers adjust base fares for Bengaluru, Mumbai, Delhi NCR, Hyderabad, Chennai, Pune, and Kolkata without any external API dependency.',
    cities: CITIES,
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

export function ScrollJourney({ children }: ScrollJourneyProps) {
  const prefersReducedMotion = useReducedMotion();
  const pathContainerRef = useRef<HTMLDivElement | null>(null);
  const roadPathRef = useRef<SVGPathElement | null>(null);

  const metricsRef = useRef({
    width: 800,
    height: 1000,
    totalLength: 1000,
  });

  const metricsSignal = useMotionValue(0);

  const { scrollYProgress } = useScroll({
    target: pathContainerRef,
    offset: ['start center', 'end center'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    mass: 0.4,
  });

  useEffect(() => {
    const container = pathContainerRef.current;
    const path = roadPathRef.current;
    if (!container || !path) return;

    const updateMetrics = () => {
      const rect = container.getBoundingClientRect();
      metricsRef.current = {
        width: rect.width || VIEWBOX_W,
        height: rect.height || VIEWBOX_H,
        totalLength: path.getTotalLength() || 1000,
      };
      metricsSignal.set(metricsSignal.get() + 1);
    };

    updateMetrics();

    const observer = new ResizeObserver(updateMetrics);
    observer.observe(container);
    return () => observer.disconnect();
  }, [metricsSignal]);

  const computePose = (rawProgress: number) => {
    const path = roadPathRef.current;
    const { width, height, totalLength } = metricsRef.current;
    const scaleX = width / VIEWBOX_W;
    const scaleY = height / VIEWBOX_H;

    if (!path || totalLength <= 0) {
      return {
        x: 400 * scaleX - VEHICLE_WIDTH / 2,
        y: 18 * scaleY - VEHICLE_HEIGHT / 2,
        rotate: 90,
      };
    }

    const progress = prefersReducedMotion
      ? 0
      : Math.min(1, Math.max(0, rawProgress));
    const distance = progress * totalLength;
    const point = path.getPointAtLength(distance);

    const prevPoint = path.getPointAtLength(Math.max(0, distance - 2));
    const nextPoint = path.getPointAtLength(Math.min(totalLength, distance + 2));

    const dx = (nextPoint.x - prevPoint.x) * scaleX;
    const dy = (nextPoint.y - prevPoint.y) * scaleY;
    const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);

    return {
      x: point.x * scaleX - VEHICLE_WIDTH / 2,
      y: point.y * scaleY - VEHICLE_HEIGHT / 2,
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

  return (
    <div className="relative overflow-x-clip bg-[var(--bg-page)]">
      <div
        ref={pathContainerRef}
        className="relative mx-auto max-w-[1040px]"
      >
        {/* Full-height winding dashed road connecting hero -> journey -> calculator -> footer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
        >
          <svg
            viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
            preserveAspectRatio="none"
            className="h-full w-full"
            fill="none"
          >
            <path
              ref={roadPathRef}
              d={WINDING_ROAD_PATH}
              stroke="var(--text-primary)"
              strokeOpacity="0.25"
              strokeWidth="2.5"
              strokeDasharray="6 8"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Scroll-linked 2-wheeler riding along the winding path using transform only */}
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
            <EditorialBikeIcon />
          </motion.div>
        </div>

        {/* Journey sections positioned along the route */}
        <section
          id="how-it-works"
          aria-label="How RideCompare works"
          className="relative z-10 scroll-mt-28 px-4 pt-14 pb-8 sm:px-8 sm:pt-20 sm:pb-12"
        >
          <div className="space-y-12 sm:space-y-16">
            {JOURNEY_STEPS.map((step) => (
              <div
                key={step.id}
                id={step.id === 'cities' ? 'cities' : undefined}
                className={`scroll-mt-28 flex ${
                  step.align === 'right' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-[0_18px_40px_-28px_rgba(60,45,20,0.35)]">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[#14161B]">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[#14161B]"
                    />
                    {step.tag}
                  </span>
                  <h2 className="font-display mt-3 text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                    {step.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {step.description}
                  </p>

                  {step.cities && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {step.cities.map((city) => (
                        <span
                          key={city.id}
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] tabular-nums"
                        >
                          {city.name} · {city.factor.toFixed(2)}×
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Fare calculator + ranked results area connected at the end of the route */}
        <div className="relative z-10">{children}</div>
      </div>
    </div>
  );
}
