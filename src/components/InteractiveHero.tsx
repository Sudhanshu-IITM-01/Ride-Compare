import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import {
  ArrowDown,
  BatteryFull,
  Bike,
  Car,
  CarFront,
  Flag,
  MapPin,
  Signal,
  Wifi,
} from 'lucide-react';
import { CITY_PLACES } from '../lib/cityPlaces';
import { computeFares, filterAndSortQuotes } from '../lib/fareEngine';
import { VehicleFilter, VehicleType } from '../lib/providers';
import { HERO_INTRO_START_SEC } from './IntroSplash';
import { LiveTicker } from './LiveTicker';

interface InteractiveHeroProps {
  pickup: string;
  drop: string;
  cityId: string;
  cityCode: string;
  cityFactor: number;
  cityCoords: string;
  vehicleFilter: VehicleFilter;
  onCompareClick: (suggestedPickup?: string, suggestedDrop?: string) => void;
}

function formatPhoneTime(date: Date): string {
  const hours = date.getHours() % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

type GridNode = { i: number; j: number };
type Point = { x: number; y: number };

interface FleetVehicle {
  kind: VehicleType;
  from: GridNode;
  to: GridNode;
  t: number;
  heading: number;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const HEADLINE_PHRASES = [
  'One honest price.',
  'Cheapest in seconds.',
  'Zero surge traps.',
  'Six apps, one tap.',
];

const ZONE_ANCHORS = [
  { x: 0.56, y: 0.25 },
  { x: 0.87, y: 0.2 },
  { x: 0.67, y: 0.56 },
  { x: 0.9, y: 0.66 },
  { x: 0.51, y: 0.83 },
  { x: 0.8, y: 0.91 },
];

function zonePlaceForCity(
  cityId: string,
  x: number,
  y: number,
  width: number,
  height: number
): string {
  const bestIdx = ZONE_ANCHORS.reduce((best, anchor, idx) => {
    const bestAnchor = ZONE_ANCHORS[best];
    const dAnchor = Math.hypot(anchor.x * width - x, anchor.y * height - y);
    const dBest = Math.hypot(
      bestAnchor.x * width - x,
      bestAnchor.y * height - y
    );
    return dAnchor < dBest ? idx : best;
  }, 0);

  const places = CITY_PLACES[cityId]?.places ?? CITY_PLACES.bengaluru.places;
  return places[bestIdx % places.length];
}

const PARK_FRACTIONS = [
  { x: 0.6, y: 0.4 },
  { x: 0.84, y: 0.82 },
  { x: 0.46, y: 0.62 },
  { x: 0.74, y: 0.14 },
];

const ROAD_NAMES = [
  'Central Ave',
  'Station Rd',
  'Outer Ring Rd',
  'Link Road',
  'Park St',
  'Airport Rd',
];

const VEHICLE_TABS: { id: VehicleType; label: string }[] = [
  { id: 'bike', label: 'Bike' },
  { id: 'auto', label: 'Auto' },
  { id: 'car', label: 'Car' },
];

const STEPS: GridNode[] = [
  { i: 1, j: 0 },
  { i: -1, j: 0 },
  { i: 0, j: 1 },
  { i: 0, j: -1 },
];

const CITY_ANGLE = -12;
const LENS_ZOOM = 1.45;
const LENS_PIN_Y = 0.5;
const FLEET_COUNT = 10;

function createCity(width: number, height: number, spacing: number) {
  const rad = (CITY_ANGLE * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const center = { x: width / 2, y: height * 0.55 };
  const reach = Math.ceil(Math.hypot(width, height) / spacing / 2) + 2;

  const toWorld = (i: number, j: number): Point => ({
    x: center.x + i * spacing * cos - j * spacing * sin,
    y: center.y + i * spacing * sin + j * spacing * cos,
  });

  const nearestNode = (x: number, y: number): GridNode => {
    const dx = x - center.x;
    const dy = y - center.y;
    return {
      i: Math.round((dx * cos + dy * sin) / spacing),
      j: Math.round((-dx * sin + dy * cos) / spacing),
    };
  };

  const inside = (node: GridNode, margin = spacing) => {
    const p = toWorld(node.i, node.j);
    return (
      p.x > -margin &&
      p.x < width + margin &&
      p.y > -margin &&
      p.y < height + margin
    );
  };

  return {
    width,
    height,
    spacing,
    center,
    reach,
    toWorld,
    nearestNode,
    inside,
  };
}

type CityModel = ReturnType<typeof createCity>;

function walkNodes(a: GridNode, b: GridNode): GridNode[] {
  const steps: GridNode[] = [];
  const cursor = { ...a };
  while (cursor.i !== b.i) {
    cursor.i += Math.sign(b.i - cursor.i);
    steps.push({ ...cursor });
  }
  while (cursor.j !== b.j) {
    cursor.j += Math.sign(b.j - cursor.j);
    steps.push({ ...cursor });
  }
  return steps;
}

function createFleet(city: CityModel) {
  const vehicles: FleetVehicle[] = [];

  const randomNode = (): GridNode => {
    for (let k = 0; k < 60; k += 1) {
      const node = {
        i: Math.floor(Math.random() * city.reach * 2) - city.reach,
        j: Math.floor(Math.random() * city.reach * 2) - city.reach,
      };
      if (city.inside(node, -city.spacing)) return node;
    }
    return { i: 0, j: 0 };
  };

  const nextRoam = (car: FleetVehicle): GridNode => {
    const back = { i: car.from.i - car.to.i, j: car.from.j - car.to.j };
    const options = STEPS.filter(
      (s) => !(s.i === back.i && s.j === back.j)
    )
      .map((s) => ({ i: car.to.i + s.i, j: car.to.j + s.j }))
      .filter((node) => city.inside(node, -city.spacing * 0.5));

    return options.length > 0
      ? options[Math.floor(Math.random() * options.length)]
      : { ...car.from };
  };

  for (let k = 0; k < FLEET_COUNT; k += 1) {
    const from = randomNode();
    const step = STEPS[Math.floor(Math.random() * 4)];
    const to = { i: from.i + step.i, j: from.j + step.j };
    const kind = VEHICLE_TABS[k % VEHICLE_TABS.length].id;
    vehicles.push({
      kind,
      from,
      to,
      t: Math.random(),
      heading: 0,
    });
  }

  const position = (car: FleetVehicle): Point => {
    const a = city.toWorld(car.from.i, car.from.j);
    const b = city.toWorld(car.to.i, car.to.j);
    return {
      x: a.x + (b.x - a.x) * car.t,
      y: a.y + (b.y - a.y) * car.t,
    };
  };

  const step = (dt: number) => {
    for (const car of vehicles) {
      let move = 0.85 * dt;
      while (move > 0) {
        const remaining = 1 - car.t;
        if (move < remaining) {
          car.t += move;
          move = 0;
        } else {
          move -= remaining;
          car.from = car.to;
          car.t = 0;
          car.to = nextRoam(car);
        }
      }
      const a = city.toWorld(car.from.i, car.from.j);
      const b = city.toWorld(car.to.i, car.to.j);
      if (car.from.i !== car.to.i || car.from.j !== car.to.j) {
        const targetAngle = Math.atan2(b.y - a.y, b.x - a.x);
        const turn = Math.atan2(
          Math.sin(targetAngle - car.heading),
          Math.cos(targetAngle - car.heading)
        );
        car.heading += turn * Math.min(1, dt * 10);
      }
    }
  };

  return { vehicles, position, step };
}

function pathFrom(points: Point[]) {
  return points
    .map(
      (pt, index) =>
        `${index === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
    )
    .join(' ');
}

function TopVehicleSvg({ kind }: { kind: VehicleType }) {
  if (kind === 'bike') {
    return (
      <svg
        viewBox="0 0 36 18"
        className="h-3.5 w-7 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_2px_3px_rgba(20,22,27,0.3)]"
        fill="none"
        aria-hidden="true"
      >
        <rect x="3" y="6.5" width="29" height="5" rx="2.5" fill="#14161B" />
        <path
          d="M27 2.5v13"
          stroke="#14161B"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <ellipse cx="16" cy="9" rx="5.5" ry="6.5" fill="#5C8244" />
        <circle
          cx="18"
          cy="9"
          r="4"
          fill="#F6B51E"
          stroke="#14161B"
          strokeWidth="1"
        />
      </svg>
    );
  }
  if (kind === 'auto') {
    return (
      <svg
        viewBox="0 0 38 22"
        className="h-4 w-7 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_2px_3px_rgba(20,22,27,0.3)]"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="34"
          height="18"
          rx="7"
          fill="#14161B"
          stroke="#F6B51E"
          strokeWidth="1.2"
        />
        <rect x="6" y="4.5" width="18" height="13" rx="3" fill="#F6B51E" />
        <rect x="27" y="5" width="6" height="12" rx="2" fill="#ECE6DA" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 42 22"
      className="h-4 w-8 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_2px_3px_rgba(20,22,27,0.3)]"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="2"
        width="40"
        height="18"
        rx="7"
        fill="#FFFFFF"
        stroke="#14161B"
        strokeOpacity="0.25"
      />
      <rect x="13" y="6" width="11" height="10" rx="2.5" fill="#F2ECE1" />
      <rect x="27" y="5" width="7" height="12" rx="3" fill="#14161B" />
      <rect x="38" y="4.5" width="2" height="3.5" rx="1" fill="#F6B51E" />
      <rect x="38" y="14" width="2" height="3.5" rx="1" fill="#F6B51E" />
    </svg>
  );
}

function CityPlanSvg({
  variant,
  city,
  river,
  parks,
}: {
  variant: 'paper' | 'app';
  city: CityModel;
  river: string;
  parks: GridNode[];
}) {
  const patternId = useId();
  const isApp = variant === 'app';
  const far = city.reach * city.spacing;
  const lines = Array.from(
    { length: city.reach * 2 + 1 },
    (_, idx) => idx - city.reach
  );
  const rad = (CITY_ANGLE * Math.PI) / 180;
  const gap = city.spacing * (isApp ? 0.1 : 0.09);

  const blocks = isApp
    ? []
    : lines.flatMap((i) =>
        lines
          .map((j) => {
            const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
            return { i, j, shade: n - Math.floor(n) };
          })
          .filter(({ i: bi, j: bj, shade }) => {
            const cx =
              city.center.x +
              (bi + 0.5) * city.spacing * Math.cos(rad) -
              (bj + 0.5) * city.spacing * Math.sin(rad);
            const cy =
              city.center.y +
              (bi + 0.5) * city.spacing * Math.sin(rad) +
              (bj + 0.5) * city.spacing * Math.cos(rad);
            return (
              shade > 0.28 &&
              cx > -city.spacing &&
              cx < city.width + city.spacing &&
              cy > -city.spacing &&
              cy < city.height + city.spacing
            );
          })
      );

  const avenues = lines.filter(
    (k) => k % 4 === 0 && Math.abs(k) < city.reach - 1
  );

  return (
    <svg
      width={city.width}
      height={city.height}
      viewBox={`0 0 ${city.width} ${city.height}`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={patternId}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx="3.5"
            cy="3.5"
            r="0.9"
            fill="var(--text-primary)"
            fillOpacity="0.16"
          />
        </pattern>
      </defs>

      {isApp && (
        <rect width={city.width} height={city.height} fill="var(--app-block)" />
      )}

      <g
        transform={`translate(${city.center.x} ${city.center.y}) rotate(${CITY_ANGLE})`}
      >
        {blocks.map((block) => (
          <rect
            key={`${block.i}:${block.j}`}
            x={block.i * city.spacing + gap}
            y={block.j * city.spacing + gap}
            width={city.spacing - gap * 2}
            height={city.spacing - gap * 2}
            rx="2"
            fill="var(--map-block)"
            fillOpacity={0.35 + block.shade * 0.65}
          />
        ))}

        {parks.map((park) => (
          <g key={`${park.i}:${park.j}`}>
            <rect
              x={park.i * city.spacing + gap}
              y={park.j * city.spacing + gap}
              width={city.spacing * 2 - gap * 2}
              height={city.spacing - gap * 2}
              rx={isApp ? city.spacing * 0.12 : 3}
              fill={isApp ? 'var(--app-park)' : 'var(--map-park)'}
            />
            {!isApp && (
              <rect
                x={park.i * city.spacing + gap}
                y={park.j * city.spacing + gap}
                width={city.spacing * 2 - gap * 2}
                height={city.spacing - gap * 2}
                rx="3"
                fill={`url(#${patternId})`}
              />
            )}
          </g>
        ))}
      </g>

      <path
        d={river}
        strokeWidth={city.spacing * 0.8}
        strokeLinecap="round"
        stroke={isApp ? 'var(--app-water)' : 'var(--map-water)'}
      />

      <g
        transform={`translate(${city.center.x} ${city.center.y}) rotate(${CITY_ANGLE})`}
      >
        {lines.map((k) => {
          const isAvenue = k % 4 === 0;
          const strokeWidth = isApp
            ? isAvenue
              ? city.spacing * 0.32
              : city.spacing * 0.2
            : isAvenue
              ? city.spacing * 0.2
              : 1;
          const strokeColor =
            isApp || isAvenue ? 'var(--map-road)' : 'var(--text-primary)';
          const strokeOpacity = isApp || isAvenue ? 1 : 0.07;

          return (
            <g key={k}>
              <line
                x1={k * city.spacing}
                x2={k * city.spacing}
                y1={-far}
                y2={far}
                strokeWidth={strokeWidth}
                stroke={strokeColor}
                strokeOpacity={strokeOpacity}
              />
              <line
                x1={-far}
                x2={far}
                y1={k * city.spacing}
                y2={k * city.spacing}
                strokeWidth={strokeWidth}
                stroke={strokeColor}
                strokeOpacity={strokeOpacity}
              />
            </g>
          );
        })}

        {!isApp &&
          avenues.map((k, index) => (
            <g
              key={`road-${k}`}
              fill="var(--text-primary)"
              fillOpacity="0.28"
            >
              <text
                x={k * city.spacing}
                y={(index % 2 ? 1.5 : -2.5) * city.spacing}
                transform={`rotate(-90 ${k * city.spacing} ${(index % 2 ? 1.5 : -2.5) * city.spacing})`}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={city.spacing * 0.17}
                fontWeight="600"
                letterSpacing="0.18em"
              >
                {ROAD_NAMES[index % ROAD_NAMES.length].toUpperCase()}
              </text>
            </g>
          ))}
      </g>
    </svg>
  );
}

function Phrase({
  text,
  reduced,
  baseDelay,
}: {
  text: string;
  reduced: boolean;
  baseDelay: number;
}) {
  return (
    <span className="inline-flex flex-wrap gap-x-[0.26em]">
      {text.split(' ').map((word, index) => (
        <motion.span
          key={`${word}-${index}`}
          initial={
            reduced
              ? false
              : { opacity: 0, y: '0.35em', filter: 'blur(10px)' }
          }
          animate={{ opacity: 1, y: '0em', filter: 'blur(0px)' }}
          exit={
            reduced
              ? undefined
              : {
                  opacity: 0,
                  y: '-0.3em',
                  filter: 'blur(10px)',
                  transition: {
                    duration: 0.35,
                    delay: index * 0.04,
                    ease: [0.4, 0, 1, 1],
                  },
                }
          }
          transition={{
            duration: reduced ? 0 : 0.65,
            delay: reduced ? 0 : baseDelay + index * 0.08,
            ease: EASE_OUT,
          }}
          className="inline-block"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

export function InteractiveHero({
  pickup,
  drop,
  cityId,
  cityCode,
  cityFactor,
  cityCoords,
  vehicleFilter,
  onCompareClick,
}: InteractiveHeroProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [phoneTime, setPhoneTime] = useState(() => formatPhoneTime(new Date()));
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>(
    []
  );
  const rippleSeqRef = useRef(0);

  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const phoneTiltX = useSpring(rawTiltX, { stiffness: 180, damping: 24 });
  const phoneTiltY = useSpring(rawTiltY, { stiffness: 180, damping: 24 });

  useEffect(() => {
    const updateClock = () => setPhoneTime(formatPhoneTime(new Date()));
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const introStart = prefersReducedMotion || isMobile ? 0 : HERO_INTRO_START_SEC;

  const [phraseIdx, setPhraseIdx] = useState(0);
  const [city, setCity] = useState<CityModel | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>('bike');
  const [dropoff, setDropoff] = useState<GridNode | null>(null);
  const [hasCustomDrop, setHasCustomDrop] = useState(false);
  const [hoverDistrict, setHoverDistrict] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const copyColRef = useRef<HTMLDivElement>(null);
  const phoneSpotRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const lensPreviewRef = useRef<SVGPathElement>(null);
  const pagePreviewRef = useRef<SVGPathElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const carRefs = useRef<(HTMLDivElement | null)[]>([]);
  const fleetRef = useRef<ReturnType<typeof createFleet> | null>(null);
  const dropoffRef = useRef<GridNode | null>(null);

  const revealPct = useMotionValue(prefersReducedMotion ? 170 : 0);
  const revealOrigin = isMobile ? '50% 74%' : '76% 50%';
  const revealMask = useMotionTemplate`radial-gradient(circle at ${revealOrigin}, #000 calc(${revealPct}% - 16%), transparent ${revealPct}%)`;

  useEffect(() => {
    if (prefersReducedMotion) {
      revealPct.set(170);
      return;
    }
    revealPct.set(0);
    const controls = animate(revealPct, 170, {
      duration: 1.6,
      delay: introStart,
      ease: EASE_OUT,
    });
    return () => controls.stop();
  }, [introStart, prefersReducedMotion, revealPct]);

  useEffect(() => {
    dropoffRef.current = dropoff;
  }, [dropoff]);

  // Rotate headline phrase after initial hero entrance
  useEffect(() => {
    if (prefersReducedMotion) return;
    const delayStart = (introStart + 3.0) * 1000;
    let intervalId: number | undefined;
    const timeoutId = window.setTimeout(() => {
      setPhraseIdx((prev) => (prev + 1) % HEADLINE_PHRASES.length);
      intervalId = window.setInterval(() => {
        setPhraseIdx((prev) => (prev + 1) % HEADLINE_PHRASES.length);
      }, 3000);
    }, delayStart);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [prefersReducedMotion, introStart]);

  // Build city & initial Pickup -> Drop route inside the phone screen
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let lastW = 0;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width === 0 || height === 0) return;
      if (width === lastW && dropoffRef.current) return;
      lastW = width;

      const spacing = width >= 1024 ? 46 : 38;
      const nextCity = createCity(width, height, spacing);
      fleetRef.current = createFleet(nextCity);
      setCity(nextCity);

      const phone = phoneSpotRef.current;
      const screen = screenRef.current;
      if (phone && screen) {
        const focusX = phone.offsetLeft + screen.offsetLeft + screen.offsetWidth / 2;
        const focusY =
          phone.offsetTop + screen.offsetTop + screen.offsetHeight * LENS_PIN_Y;
        const pickupNode = nextCity.nearestNode(focusX, focusY);
        // 1 block left & 1 block up keeps initial Drop cleanly inside phone screen
        setDropoff({ i: pickupNode.i - 1, j: pickupNode.j - 1 });
        setHasCustomDrop(false);
      }
    });

    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const river = useMemo(() => {
    if (!city) return '';
    const { width: w, height: h } = city;
    return `M ${w * 0.36} ${h * 1.04} C ${w * 0.5} ${h * 0.74}, ${w * 0.6} ${h * 0.66}, ${w * 0.74} ${h * 0.5} S ${w * 0.93} ${h * 0.12}, ${w * 1.04} ${h * 0.02}`;
  }, [city]);

  const parks = useMemo(() => {
    if (!city) return [];
    return PARK_FRACTIONS.map((p) =>
      city.nearestNode(p.x * city.width, p.y * city.height)
    );
  }, [city]);

  // Single rAF loop for cruising fleet + aligning phone lens with underlying paper map
  useEffect(() => {
    const stage = stageRef.current;
    if (!city || !stage) return;

    let frame = 0;
    let onScreen = true;
    let lastTime = performance.now();
    const box = { width: 0, height: 0, left: 0, top: 0 };

    const measure = () => {
      const phone = phoneSpotRef.current;
      const screen = screenRef.current;
      if (!phone || !screen) return;
      box.width = screen.offsetWidth;
      box.height = screen.offsetHeight;
      box.left = phone.offsetLeft + screen.offsetLeft;
      box.top = phone.offsetTop + screen.offsetTop;
    };

    measure();
    const layoutObserver = new ResizeObserver(measure);
    layoutObserver.observe(stage);
    if (phoneSpotRef.current) layoutObserver.observe(phoneSpotRef.current);
    if (screenRef.current) layoutObserver.observe(screenRef.current);
    window.addEventListener('resize', measure);

    const drawStaticOrFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const fleet = fleetRef.current;

      if (fleet && box.width > 0) {
        if (!prefersReducedMotion) fleet.step(dt);

        const pin = { x: box.width / 2, y: box.height * LENS_PIN_Y };
        const focus = { x: box.left + pin.x, y: box.top + pin.y };

        const toScreen = (pt: Point) => ({
          x: (pt.x - focus.x) * LENS_ZOOM + pin.x,
          y: (pt.y - focus.y) * LENS_ZOOM + pin.y,
        });

        if (mapRef.current) {
          mapRef.current.style.transform = `translate(${pin.x - focus.x * LENS_ZOOM}px, ${pin.y - focus.y * LENS_ZOOM}px) scale(${LENS_ZOOM})`;
        }

        fleet.vehicles.forEach((car, idx) => {
          const seen = toScreen(fleet.position(car));
          const el = carRefs.current[idx];
          if (el) {
            el.style.transform = `translate(${seen.x}px, ${seen.y}px) rotate(${car.heading}rad)`;
          }
        });

        const node = city.nearestNode(focus.x, focus.y);
        const drop = dropoffRef.current;
        const preview = drop
          ? [node, ...walkNodes(node, drop)].map((n) => city.toWorld(n.i, n.j))
          : [];

        const lensD = preview.length > 1 ? pathFrom(preview.map(toScreen)) : '';
        const pageD =
          hasCustomDrop && preview.length > 1 ? pathFrom(preview) : '';
        lensPreviewRef.current?.setAttribute('d', lensD);
        pagePreviewRef.current?.setAttribute('d', pageD);
      }

      if (!prefersReducedMotion) {
        frame = window.requestAnimationFrame(drawStaticOrFrame);
      }
    };

    const syncRun = () => {
      const shouldRun = onScreen && !document.hidden && !prefersReducedMotion;
      if (shouldRun && !frame) {
        lastTime = performance.now();
        frame = window.requestAnimationFrame(drawStaticOrFrame);
      } else if (!shouldRun && frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    if (prefersReducedMotion) {
      drawStaticOrFrame(performance.now());
    } else {
      frame = window.requestAnimationFrame(drawStaticOrFrame);
    }

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      syncRun();
    });
    io.observe(stage);
    document.addEventListener('visibilitychange', syncRun);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      io.disconnect();
      layoutObserver.disconnect();
      window.removeEventListener('resize', measure);
      document.removeEventListener('visibilitychange', syncRun);
    };
  }, [city, prefersReducedMotion, dropoff, hasCustomDrop]);

  useEffect(() => {
    if (vehicleFilter !== 'all') {
      setSelectedVehicle(vehicleFilter);
    }
  }, [vehicleFilter]);

  // Any edit from the booking form returns phone preview control to live form values
  useEffect(() => {
    setHasCustomDrop(false);
  }, [pickup, drop, cityId]);

  const cityDefaults = CITY_PLACES[cityId] ?? CITY_PLACES.bengaluru;
  const fallbackCityPickup =
    cityDefaults.pickupPlaceholder.replace(/^e\.g\.\s*/i, '') ||
    cityDefaults.places[0];
  const fallbackCityDrop =
    cityDefaults.dropPlaceholder.replace(/^e\.g\.\s*/i, '') ||
    cityDefaults.places[1];

  const displayPickup = pickup.trim() || fallbackCityPickup;

  const dropPoint =
    city && dropoff ? city.toWorld(dropoff.i, dropoff.j) : null;
  const mapDropDistrict = useMemo(() => {
    if (!hasCustomDrop) return fallbackCityDrop;
    if (city && dropPoint) {
      const tapped = zonePlaceForCity(
        cityId,
        dropPoint.x,
        dropPoint.y,
        city.width,
        city.height
      );
      return tapped === displayPickup
        ? cityDefaults.places.find((p) => p !== displayPickup) ?? fallbackCityDrop
        : tapped;
    }
    return fallbackCityDrop;
  }, [
    city,
    cityDefaults.places,
    cityId,
    displayPickup,
    dropPoint,
    fallbackCityDrop,
    hasCustomDrop,
  ]);

  const displayDrop = hasCustomDrop
    ? mapDropDistrict
    : drop.trim() || fallbackCityDrop;

  const liveQuotes = useMemo(() => {
    const quotes = computeFares(displayPickup, displayDrop, cityFactor, 'all');
    const bestPerType = new Map<VehicleType, { fare: number; eta: number }>();
    for (const type of ['bike', 'auto', 'car'] as VehicleType[]) {
      const sorted = filterAndSortQuotes(quotes, type, 'cheapest');
      if (sorted[0]) {
        bestPerType.set(type, { fare: sorted[0].fare, eta: sorted[0].eta });
      }
    }
    return bestPerType;
  }, [displayPickup, displayDrop, cityFactor]);

  const activeFare = liveQuotes.get(selectedVehicle)?.fare ?? 110;
  const activeEta = liveQuotes.get(selectedVehicle)?.eta ?? 3;

  const isOnCopyOrPhone = (
    target: EventTarget | null,
    clientX: number,
    clientY: number
  ) => {
    if (target instanceof Element && target.closest('.rc-phone-spot')) {
      return true;
    }
    const copyBox = copyColRef.current?.getBoundingClientRect();
    if (!copyBox) return false;
    const pad = 28;
    return (
      clientX > copyBox.left - pad &&
      clientX < copyBox.right + pad &&
      clientY > copyBox.top - pad &&
      clientY < copyBox.bottom + pad
    );
  };

  const handleMapTap = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!city || isOnCopyOrPhone(e.target, e.clientX, e.clientY)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const tapX = e.clientX - rect.left;
    const tapY = e.clientY - rect.top;
    setDropoff(city.nearestNode(tapX, tapY));
    setHasCustomDrop(true);

    if (!prefersReducedMotion) {
      const id = ++rippleSeqRef.current;
      setRipples((prev) => [...prev.slice(-3), { id, x: tapX, y: tapY }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 950);
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const cursorEl = cursorRef.current;
    if (!city || !cursorEl) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (!prefersReducedMotion && rect.width > 0 && rect.height > 0) {
      const nx = (px / rect.width - 0.5) * 2;
      const ny = (py / rect.height - 0.5) * 2;
      rawTiltX.set(-ny * 2.2);
      rawTiltY.set(nx * 2.8);
    }

    const free =
      e.pointerType === 'mouse' &&
      !isOnCopyOrPhone(e.target, e.clientX, e.clientY);

    cursorEl.style.transform = `translate(${px}px, ${py}px)`;
    cursorEl.style.opacity = free ? '1' : '0';
    e.currentTarget.style.cursor = free ? 'crosshair' : '';

    const name = free
      ? zonePlaceForCity(cityId, px, py, city.width, city.height)
      : null;
    if (name !== hoverDistrict) setHoverDistrict(name);
  };

  const handlePointerLeave = () => {
    if (cursorRef.current) cursorRef.current.style.opacity = '0';
    rawTiltX.set(0);
    rawTiltY.set(0);
    setHoverDistrict(null);
  };

  const at = (delay: number) => (prefersReducedMotion ? 0 : introStart + delay);

  // Phone entrance happens early (0.1s) behind splash so clip-path lands cleanly at y=0
  const phoneDropDelay = prefersReducedMotion ? 0 : 0.1;
  const routeDrawDelay = prefersReducedMotion
    ? 0
    : Math.max(introStart + 0.15, phoneDropDelay + 1.0);

  return (
    <section
      id="compare"
      ref={stageRef}
      onClick={handleMapTap}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="paper-grain relative -mt-[72px] flex min-h-[min(100dvh,740px)] items-center overflow-hidden rounded-b-[28px] lg:rounded-b-[40px] border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] pt-[88px] pb-8 sm:pt-[96px] sm:pb-10"
    >
      {/* Underlying city map with radial reveal & mask */}
      {city && (
        <motion.div
          aria-hidden="true"
          style={{
            WebkitMaskImage: revealMask,
            maskImage: revealMask,
          }}
          className="pointer-events-none absolute inset-0 z-0"
        >
          <div className="map-mask absolute inset-0">
            <CityPlanSvg
              variant="paper"
              city={city}
              river={river}
              parks={parks}
            />

            <svg
              className="absolute inset-0 size-full overflow-visible"
              aria-hidden="true"
            >
              <path
                ref={pagePreviewRef}
                fill="none"
                stroke="var(--text-primary)"
                strokeOpacity="0.65"
                strokeWidth="3"
                strokeDasharray="1 9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </motion.div>
      )}

      {/* Tapped Drop-off Flag Pin on the open paper map */}
      <AnimatePresence>
        {hasCustomDrop && dropPoint && (
          <motion.div
            key={`${dropoff?.i}:${dropoff?.j}`}
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, y: -14, scale: 0.85 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            style={{ left: dropPoint.x, top: dropPoint.y }}
            className="pointer-events-none absolute z-10 hidden md:block"
          >
            <span className="absolute bottom-[18px] left-0 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1 pr-3 pl-1.5 text-xs font-semibold whitespace-nowrap text-[var(--text-primary)] shadow-[0_14px_28px_-16px_rgba(60,45,20,0.5)]">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-[#14161B] text-white">
                <Flag className="h-2.5 w-2.5" aria-hidden="true" />
              </span>
              {mapDropDistrict}
              <span className="font-medium text-[var(--text-secondary)] tabular-nums">
                ₹{activeFare} · {activeEta}m
              </span>
            </span>
            <span className="absolute bottom-0 left-0 h-[18px] w-[2px] -translate-x-1/2 bg-[var(--text-primary)]" />
            <span className="absolute top-0 left-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--text-primary)]" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expanding marigold ripple rings on map tap */}
      <AnimatePresence>
        {ripples.map((r) => (
          <motion.span
            key={r.id}
            aria-hidden="true"
            style={{ left: r.x, top: r.y }}
            initial={{ width: 14, height: 14, opacity: 0.75 }}
            animate={{ width: 150, height: 150, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F6B51E]"
          />
        ))}
      </AnimatePresence>

      {/* Interactive map pointer crosshair + district tooltip */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-10 opacity-0 transition-opacity duration-200 hidden md:block"
      >
        <span className="absolute top-0 left-0 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#14161B]/45 bg-[#F6B51E]/25 dark:border-white/50" />
        <span className="absolute top-4 left-4 rounded-full bg-[#14161B] px-3 py-1 text-[11px] font-semibold whitespace-nowrap text-white shadow-md">
          Check {hoverDistrict}
        </span>
      </div>

      {/* Main split hero content */}
      <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-8 lg:px-14 pointer-events-none">
        <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 md:gap-8 lg:gap-10">
          {/* Left editorial copy column */}
          <div
            ref={copyColRef}
            className="pointer-events-auto md:col-span-6 lg:col-span-7"
            style={{ textShadow: '0 0 18px var(--bg-panel)' }}
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0.01, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: at(0), ease: EASE_OUT }}
              className="mb-5"
            >
              <LiveTicker />
            </motion.div>

            <h1 className="font-display text-4xl font-extrabold tracking-[-0.04em] leading-[0.98] text-[var(--text-primary)] sm:text-5xl lg:text-[64px]">
              <span className="block overflow-hidden pb-[0.04em]">
                <motion.span
                  initial={prefersReducedMotion ? false : { y: '105%' }}
                  animate={{ y: '0%' }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.85,
                    delay: at(0.08),
                    ease: EASE_OUT,
                  }}
                  className="block"
                >
                  Every ride app.
                </motion.span>
              </span>
              <span className="block min-h-[1.06em] overflow-hidden text-[var(--accent)]">
                <motion.span
                  initial={prefersReducedMotion ? false : { y: '105%' }}
                  animate={{ y: '0%' }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.85,
                    delay: at(0.18),
                    ease: EASE_OUT,
                  }}
                  className="block"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <Phrase
                      key={HEADLINE_PHRASES[phraseIdx]}
                      text={HEADLINE_PHRASES[phraseIdx]}
                      reduced={prefersReducedMotion}
                      baseDelay={phraseIdx === 0 ? at(0.22) : 0.12}
                    />
                  </AnimatePresence>
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0.01, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: at(0.28), ease: EASE_OUT }}
              className="mt-5 max-w-[28rem] text-[15.5px] leading-[1.6] text-[var(--text-secondary)] sm:text-[17px]"
            >
              Compare estimated fares and pickup times across Uber, Ola, Rapido,
              Namma Yatri, inDrive, and BluSmart. Tap anywhere on the map to
              preview a route.
            </motion.p>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0.01, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: at(0.38), ease: EASE_OUT }}
              className="mt-7 flex flex-wrap items-center gap-3"
            >
              <button
                type="button"
                onClick={() => onCompareClick(displayPickup, displayDrop)}
                className="rc-cta font-display text-[15px] font-bold"
              >
                <span aria-hidden="true" className="rc-cta-fill" />
                <span className="relative grid overflow-hidden">
                  <span className="rc-cta-label rc-cta-label-rest">
                    Compare fares
                  </span>
                  <span
                    aria-hidden="true"
                    className="rc-cta-label rc-cta-label-hover"
                  >
                    See all 9 rides
                  </span>
                </span>
              </button>

              <a
                href="#how-it-works"
                className="inline-flex h-[52px] items-center justify-center rounded-[14px] border border-[var(--border-strong)] bg-[var(--bg-surface)]/80 px-5 text-sm font-semibold text-[var(--text-primary)] backdrop-blur-sm hover:bg-[var(--bg-surface)] transition-colors"
              >
                See how it works
              </a>
            </motion.div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0.01, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: at(0.48), ease: EASE_OUT }}
              className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[var(--text-secondary)]"
            >
              <span className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                />
                7 Indian cities
              </span>
              <span>9 ride tiers</span>
              <span>No login required</span>
            </motion.div>
          </div>

          {/* Right column: interactive Phone Lens */}
          <div className="pointer-events-auto md:col-span-6 lg:col-span-5 flex justify-center md:justify-end">
            <div ref={phoneSpotRef} className="rc-phone-spot relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-4 -inset-x-6 rounded-full bg-[radial-gradient(closest-side,rgba(246,181,30,0.28),transparent)] blur-xl"
              />

              <motion.div
                initial={
                  prefersReducedMotion ? false : { y: -40, opacity: 0 }
                }
                animate={{ y: 0, opacity: 1 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        type: 'spring',
                        stiffness: 120,
                        damping: 16,
                        delay: phoneDropDelay,
                      }
                }
                style={
                  prefersReducedMotion
                    ? {
                        background:
                          'linear-gradient(150deg, #d8c9b1 0%, #8a7b67 22%, #3b352e 52%, #a8977c 100%)',
                      }
                    : {
                        rotateX: phoneTiltX,
                        rotateY: phoneTiltY,
                        transformPerspective: 900,
                        background:
                          'linear-gradient(150deg, #d8c9b1 0%, #8a7b67 22%, #3b352e 52%, #a8977c 100%)',
                      }
                }
                className="relative w-[clamp(220px,calc((100dvh-165px)*0.465),292px)] rounded-[40px] p-[6px] shadow-[0_50px_85px_-38px_rgba(60,45,20,0.48),0_20px_38px_-24px_rgba(60,45,20,0.4)]"
              >
                <div className="rounded-[38px] bg-[#0d0e10] p-[6px]">
                  <div
                    ref={screenRef}
                    className="rc-phone-screen relative aspect-[0.465] overflow-hidden rounded-[32px] bg-[var(--app-block)] text-[var(--text-primary)]"
                  >
                    {/* Live zoomed app map aligned with the underlying paper city */}
                    <div className="absolute inset-0">
                      <div
                        ref={mapRef}
                        className="absolute top-0 left-0 origin-top-left will-change-transform"
                      >
                        {city && (
                          <CityPlanSvg
                            variant="app"
                            city={city}
                            river={river}
                            parks={parks}
                          />
                        )}
                      </div>

                      {/* Unified Pickup -> Drop route path inside phone */}
                      {hasCustomDrop ? (
                        <svg
                          className="absolute inset-0 size-full overflow-visible"
                          aria-hidden="true"
                        >
                          <path
                            ref={lensPreviewRef}
                            fill="none"
                            stroke="var(--text-primary)"
                            strokeOpacity="0.6"
                            strokeWidth="3.5"
                            strokeDasharray="2 7"
                            strokeLinecap="round"
                          />
                        </svg>
                      ) : (
                        <svg
                          viewBox="0 0 266 572"
                          preserveAspectRatio="none"
                          className="absolute inset-0 size-full overflow-visible"
                          aria-hidden="true"
                        >
                          <path
                            d="M 133 286 C 116 250, 96 245, 79.8 205.9"
                            fill="none"
                            stroke="var(--text-primary)"
                            strokeOpacity="0.2"
                            strokeWidth="3.5"
                            strokeDasharray="2 6"
                            strokeLinecap="round"
                          />
                          <motion.path
                            d="M 133 286 C 116 250, 96 245, 79.8 205.9"
                            fill="none"
                            stroke="#F6B51E"
                            strokeWidth="4"
                            strokeLinecap="round"
                            pathLength={1}
                            strokeDasharray="1"
                            initial={
                              prefersReducedMotion
                                ? { strokeDashoffset: 0 }
                                : { strokeDashoffset: 1 }
                            }
                            animate={{ strokeDashoffset: 0 }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.9,
                              delay: routeDrawDelay,
                              ease: EASE_OUT,
                            }}
                          />
                        </svg>
                      )}

                      {/* Cruising live vehicles inside the phone screen */}
                      {Array.from({ length: FLEET_COUNT }, (_, idx) => (
                        <div
                          key={idx}
                          ref={(el) => {
                            carRefs.current[idx] = el;
                          }}
                          className="absolute top-0 left-0 will-change-transform"
                        >
                          <TopVehicleSvg
                            kind={VEHICLE_TABS[idx % VEHICLE_TABS.length].id}
                          />
                        </div>
                      ))}

                      {/* Default Drop pin inside phone before user taps map */}
                      {!hasCustomDrop && (
                        <div
                          className="absolute left-[30%] top-[36%] -translate-x-1/2 -translate-y-full flex flex-col items-center"
                          aria-hidden="true"
                        >
                          <span className="mb-1 rounded-full bg-white px-2 py-0.5 text-[9.5px] font-bold text-[#14161B] shadow-sm">
                            Drop
                          </span>
                          <span className="grid h-3.5 w-3.5 place-items-center rounded-full border-2 border-[#14161B] bg-white">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#14161B]" />
                          </span>
                          <span className="h-2 w-[2px] bg-[#14161B]" />
                        </div>
                      )}

                      {/* Center Pickup pin inside phone */}
                      <div
                        className="absolute left-1/2 -translate-x-1/2 -translate-y-full flex flex-col items-center"
                        style={{ top: `${LENS_PIN_Y * 100}%` }}
                        aria-hidden="true"
                      >
                        <span className="mb-1 rounded-full bg-[#14161B] px-2.5 py-0.5 text-[10px] font-semibold text-white whitespace-nowrap shadow-sm">
                          {activeEta} min
                        </span>
                        <span className="grid h-4 w-4 place-items-center rounded-full border-2 border-[#14161B] bg-[#F6B51E]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#14161B]" />
                        </span>
                        <span className="h-2.5 w-[2px] bg-[#14161B]" />
                      </div>
                    </div>

                    {/* Top status fade + Dynamic Island */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[126px]"
                      style={{
                        background:
                          'linear-gradient(to bottom, var(--bg-surface) 34%, transparent)',
                      }}
                    />
                    <div className="relative z-10 flex items-center justify-between px-5 pt-2.5 text-[10.5px] font-semibold tabular-nums">
                      <time>{phoneTime}</time>
                      <span className="h-[18px] w-[66px] rounded-full bg-black" />
                      <span className="flex items-center gap-1">
                        <Signal className="h-3 w-3" aria-hidden="true" />
                        <Wifi className="h-3 w-3" aria-hidden="true" />
                        <BatteryFull className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>

                    {/* Top app search bar */}
                    <div className="relative z-10 mx-3 mt-1.5">
                      <div className="flex items-center justify-between px-1 mb-1">
                        <span className="flex items-center gap-1.5 font-display text-xs font-bold tracking-tight">
                          <span className="grid h-4 w-4 place-items-center rounded bg-[#F6B51E] text-[8px] font-extrabold text-[#14161B]">
                            R
                          </span>
                          RideCompare
                        </span>
                        <span className="rounded-full bg-[#FDEFC8] px-2 py-0.5 text-[9.5px] font-semibold text-[#14161B]">
                          {cityCode}
                        </span>
                      </div>
                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 shadow-[0_8px_18px_-12px_rgba(20,22,27,0.4)]">
                        <div className="flex items-center gap-2 text-[11px]">
                          <MapPin
                            className="h-3 w-3 shrink-0 text-[var(--text-primary)]"
                            aria-hidden="true"
                          />
                          <span className="truncate font-semibold">
                            {displayPickup}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-1 text-[11px]">
                          <Flag
                            className="h-3 w-3 shrink-0 text-[#F6B51E]"
                            aria-hidden="true"
                          />
                          <span className="truncate font-semibold">
                            {displayDrop}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Interactive bottom sheet inside phone */}
                    <div className="absolute inset-x-0 bottom-0 z-10 rounded-t-[20px] bg-[var(--bg-surface)] px-3 pt-2 pb-3 shadow-[0_-12px_24px_-16px_rgba(20,22,27,0.35)]">
                      <span
                        aria-hidden="true"
                        className="mx-auto mb-1.5 block h-1 w-7 rounded-full bg-[var(--text-primary)]/15"
                      />
                      <div className="flex items-baseline justify-between mb-1.5">
                        <p className="truncate font-display text-xs font-bold">
                          To {displayDrop}
                        </p>
                        <span className="text-[10px] font-medium text-[var(--text-secondary)]">
                          Tap map
                        </span>
                      </div>

                      <div
                        role="radiogroup"
                        aria-label="Preview vehicle type"
                        className="grid grid-cols-3 gap-1.5"
                      >
                        {VEHICLE_TABS.map((tab) => {
                          const quote = liveQuotes.get(tab.id);
                          const isSelected = selectedVehicle === tab.id;
                          const Icon =
                            tab.id === 'bike'
                              ? Bike
                              : tab.id === 'auto'
                                ? Car
                                : CarFront;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              onClick={() => setSelectedVehicle(tab.id)}
                              className={`flex flex-col items-center rounded-xl border py-1.5 text-center transition-colors ${
                                isSelected
                                  ? 'border-[#14161B] bg-[#FDEFC8]/65 dark:border-[#FFB238] dark:bg-[#FFB238]/15'
                                  : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="mt-0.5 text-[10.5px] font-semibold">
                                {tab.label}
                              </span>
                              <span className="text-[9.5px] text-[var(--text-secondary)] tabular-nums">
                                ₹{quote?.fare ?? 110} · {quote?.eta ?? 3}m
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onCompareClick(displayPickup, displayDrop)
                        }
                        className="mt-2 flex h-9 w-full items-center justify-center rounded-xl bg-[#FFB238] text-[12px] font-bold text-[#14161B] hover:brightness-105 transition-[filter]"
                      >
                        Compare all 9 fares
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Live active city GPS coordinates */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 right-6 z-10 hidden lg:inline-block rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--text-secondary)] tabular-nums"
      >
        {cityCode} · {cityCoords}
      </span>

      {/* Subtle bottom SCROLL cue inviting into Story Mode */}
      <a
        href="#how-it-works"
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-auto absolute bottom-2.5 left-1/2 z-10 hidden -translate-x-1/2 sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-[var(--text-secondary)] shadow-sm hover:border-[#F6B51E] hover:text-[var(--text-primary)] transition-colors"
      >
        <span>SCROLL</span>
        <motion.span
          animate={prefersReducedMotion ? undefined : { y: [0, 3, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden="true"
        >
          <ArrowDown className="h-3 w-3 text-[#F6B51E]" />
        </motion.span>
      </a>
    </section>
  );
}
