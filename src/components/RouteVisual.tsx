import { motion, useReducedMotion } from 'framer-motion';
import { TripMetrics } from '../lib/fareEngine';

interface RouteVisualProps {
  searchId: number;
  pickup: string;
  drop: string;
  trip: TripMetrics | null;
}

export function RouteVisual({ searchId, pickup, drop, trip }: RouteVisualProps) {
  const prefersReducedMotion = useReducedMotion();
  const hasRoute = searchId > 0 && trip !== null;

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
        <span className="truncate font-medium text-[var(--text-primary)] max-w-[36%]">
          {hasRoute ? pickup : 'Pickup point'}
        </span>

        <div className="relative flex-1 flex items-center justify-center min-w-[72px]">
          <svg
            viewBox="0 0 180 28"
            className="h-7 w-full overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M 10 18 Q 90 2 170 18"
              fill="none"
              stroke="var(--border-strong)"
              strokeWidth="2"
              strokeDasharray="4 4"
              strokeLinecap="round"
            />
            {hasRoute && (
              <motion.path
                key={searchId}
                d="M 10 18 Q 90 2 170 18"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.8"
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
                  duration: prefersReducedMotion ? 0 : 0.65,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            )}
            <circle
              cx="10"
              cy="18"
              r="4.5"
              fill="var(--bg-surface)"
              stroke="var(--text-primary)"
              strokeWidth="2"
            />
            <circle
              cx="170"
              cy="18"
              r="4.5"
              fill={hasRoute ? 'var(--accent)' : 'var(--bg-surface)'}
              stroke="var(--accent)"
              strokeWidth="2"
            />
          </svg>
        </div>

        <span className="truncate font-medium text-[var(--text-primary)] text-right max-w-[36%]">
          {hasRoute ? drop : 'Drop point'}
        </span>
      </div>

      {hasRoute && trip && (
        <div className="mt-1 flex items-center justify-center gap-2 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
          <span>{trip.distanceKm.toFixed(1)} km estimated route</span>
          <span aria-hidden="true">·</span>
          <span>~{trip.durationMin} min drive</span>
        </div>
      )}
    </div>
  );
}
