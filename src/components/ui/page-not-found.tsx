import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Compass, Home, MapPin } from 'lucide-react';
import { EditorialBikeIcon } from '../ScrollJourney';

export interface NotFoundPageProps {
  requestedPath?: string;
  onGoBack?: () => void;
  onGoHome?: () => void;
}

export function isNotFoundPath(pathname: string): boolean {
  const normalized = pathname.trim().replace(/\/+$/, '') || '/';
  return normalized !== '/' && normalized !== '/index.html';
}

export default function NotFoundPage({
  requestedPath,
  onGoBack,
  onGoHome,
}: NotFoundPageProps) {
  const handleHome = () => {
    if (onGoHome) {
      onGoHome();
      return;
    }
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleBack = () => {
    if (onGoBack) {
      onGoBack();
      return;
    }
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back();
    } else {
      handleHome();
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#14161B]">
      <CircleAnimation />
      <CharactersAnimation />
      <MessageDisplay
        requestedPath={requestedPath}
        onGoBack={handleBack}
        onGoHome={handleHome}
      />
    </div>
  );
}

interface MessageDisplayProps {
  requestedPath?: string;
  onGoBack: () => void;
  onGoHome: () => void;
}

function MessageDisplay({
  requestedPath,
  onGoBack,
  onGoHome,
}: MessageDisplayProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [isVisible, setIsVisible] = useState(() => prefersReducedMotion);

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsVisible(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setIsVisible(true);
    }, 950);

    return () => window.clearTimeout(timer);
  }, [prefersReducedMotion]);

  return (
    <div className="relative z-20 mx-4 flex w-full max-w-lg flex-col items-center justify-center">
      <div
        className={`w-full rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 sm:p-9 text-center shadow-[0_32px_68px_-28px_rgba(20,22,27,0.45)] transition-all duration-500 ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
        }`}
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-[#FDEFC8] px-3 py-1 text-[11px] font-bold tracking-wider uppercase text-[#14161B]">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[#F6B51E]"
          />
          Wrong Turn · Route 404
        </span>

        <h1 className="font-display mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Page Not Found
        </h1>

        <div
          aria-hidden="true"
          className="font-display mt-2 text-[76px] sm:text-[92px] font-extrabold leading-none tracking-tighter text-[var(--text-primary)]"
          style={{ textShadow: '4px 4px 0 #F6B51E' }}
        >
          404
        </div>

        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
          This route took a detour — the page you&apos;re looking for may have
          been moved, renamed, or doesn&apos;t exist.
        </p>

        {requestedPath && (
          <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]">
            <MapPin className="h-3 w-3 text-[#F6B51E]" aria-hidden="true" />
            {requestedPath}
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoBack}
            className="group inline-flex items-center gap-2 rounded-xl border-2 border-[var(--text-primary)] bg-transparent px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-all duration-200 hover:bg-[var(--text-primary)] hover:text-[var(--bg-surface)]"
          >
            <ArrowLeft
              className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            Go Back
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FFB238] px-5 py-2.5 text-sm font-bold text-[#14161B] shadow-[0_12px_24px_-12px_rgba(246,181,30,0.85)] transition-all duration-200 hover:brightness-105"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Go Home
          </button>
        </div>
      </div>
    </div>
  );
}

const DRIFT_ITEMS = [
  { id: 'bike-fast', top: '12%', duration: 2.6, rotate: 0 },
  { id: 'pin-spin', top: '28%', duration: 4.2, rotate: -360 },
  { id: 'wheel-spin', top: '68%', duration: 3.4, rotate: 360 },
  { id: 'bike-slow', top: '80%', duration: 4.8, rotate: 0 },
];

function CharactersAnimation() {
  const prefersReducedMotion = Boolean(useReducedMotion());

  if (prefersReducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
    >
      {DRIFT_ITEMS.map((item) => (
        <motion.div
          key={item.id}
          style={{ top: item.top }}
          initial={{ x: '105vw' }}
          animate={{ x: '-22vw' }}
          transition={{ duration: item.duration, ease: 'linear' }}
          className="absolute left-0"
        >
          <motion.div
            animate={item.rotate ? { rotate: item.rotate } : undefined}
            transition={
              item.rotate
                ? { duration: 1.6, repeat: Infinity, ease: 'linear' }
                : undefined
            }
          >
            {item.id.startsWith('bike') ? (
              <div className="scale-x-[-1]">
                <EditorialBikeIcon className="h-12 w-[72px]" />
              </div>
            ) : item.id === 'pin-spin' ? (
              <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-[#14161B] bg-[#F6B51E] text-[#14161B] shadow-md">
                <Compass className="h-5 w-5" />
              </span>
            ) : (
              <svg viewBox="0 0 40 40" className="h-10 w-10">
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  fill="#14161B"
                  stroke="#F6B51E"
                  strokeWidth="3"
                />
                <circle cx="20" cy="20" r="6" fill="#F8F5EE" />
                <line
                  x1="20"
                  y1="4"
                  x2="20"
                  y2="36"
                  stroke="#F6B51E"
                  strokeWidth="1.5"
                />
                <line
                  x1="4"
                  y1="20"
                  x2="36"
                  y2="20"
                  stroke="#F6B51E"
                  strokeWidth="1.5"
                />
              </svg>
            )}
          </motion.div>
        </motion.div>
      ))}

      {/* Resting parked scooter near bottom corner */}
      <div className="absolute bottom-5 left-8 hidden sm:block opacity-85">
        <EditorialBikeIcon className="h-12 w-[72px]" />
      </div>
    </div>
  );
}

interface Circulo {
  x: number;
  y: number;
  size: number;
}

function CircleAnimation() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestIdRef = useRef<number>();
  const timerRef = useRef(0);
  const circulosRef = useRef<Circulo[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const getFillColor = () =>
      document.documentElement.classList.contains('dark')
        ? '#0E111B'
        : '#F4F0E8';

    const paintStatic = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      ctx.fillStyle = getFillColor();
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };

    if (prefersReducedMotion) {
      paintStatic();
      window.addEventListener('resize', paintStatic);
      return () => window.removeEventListener('resize', paintStatic);
    }

    const initArr = () => {
      circulosRef.current = [];
      for (let index = 0; index < 300; index++) {
        const randomX =
          Math.floor(
            Math.random() * (canvas.width * 3 - canvas.width * 1.2 + 1)
          ) +
          canvas.width * 1.2;
        const randomY =
          Math.floor(
            Math.random() * (canvas.height - canvas.height * -0.2 + 1)
          ) +
          canvas.height * -0.2;
        const size = canvas.width / 1000;
        circulosRef.current.push({ x: randomX, y: randomY, size });
      }
    };

    const draw = () => {
      const context = canvas.getContext('2d');
      if (!context) return;

      timerRef.current += 1;
      context.setTransform(1, 0, 0, 1, 0, 0);

      const distanceX = canvas.width / 80;
      const growthRate = canvas.width / 1000;

      context.fillStyle = getFillColor();
      context.clearRect(0, 0, canvas.width, canvas.height);

      circulosRef.current.forEach((circulo) => {
        context.beginPath();
        if (timerRef.current < 65) {
          circulo.x -= distanceX;
          circulo.size += growthRate;
        } else if (timerRef.current < 500) {
          circulo.x -= distanceX * 0.02;
          circulo.size += growthRate * 0.2;
        }
        context.arc(circulo.x, circulo.y, circulo.size, 0, Math.PI * 2);
        context.fill();
      });

      if (timerRef.current > 500) {
        if (requestIdRef.current) cancelAnimationFrame(requestIdRef.current);
        return;
      }

      requestIdRef.current = window.requestAnimationFrame(draw);
    };

    const start = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      timerRef.current = 0;
      if (requestIdRef.current) cancelAnimationFrame(requestIdRef.current);
      initArr();
      draw();
    };

    start();
    window.addEventListener('resize', start);

    return () => {
      window.removeEventListener('resize', start);
      if (requestIdRef.current) cancelAnimationFrame(requestIdRef.current);
    };
  }, [prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
