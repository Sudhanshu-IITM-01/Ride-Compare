import { motion, useReducedMotion } from 'framer-motion';
import { CreditCard, ExternalLink } from 'lucide-react';
import { RideQuote } from '../lib/fareEngine';
import { VehicleType } from '../lib/providers';
import { useCountUp } from '../lib/useCountUp';

interface RideRowProps {
  quote: RideQuote;
  rank: number;
  isCheapest: boolean;
  isFastest: boolean;
  searchId: number;
  onPayRide: (quote: RideQuote) => void;
}

const VEHICLE_LABELS: Record<VehicleType, string> = {
  bike: 'Bike',
  auto: 'Auto',
  car: 'Car',
};

export function RideRow({
  quote,
  rank,
  isCheapest,
  isFastest,
  searchId,
  onPayRide,
}: RideRowProps) {
  const prefersReducedMotion = useReducedMotion();
  const displayedFare = useCountUp(quote.fare, searchId);

  return (
    <motion.li
      variants={
        prefersReducedMotion
          ? undefined
          : {
              hidden: { opacity: 0, y: 8 },
              visible: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
              },
            }
      }
      className={`relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 overflow-hidden rounded-2xl border px-4 py-3.5 sm:px-5 transition-colors ${
        isCheapest
          ? 'border-[var(--accent-border)] bg-[var(--bg-surface)] shadow-[0_14px_28px_-20px_rgba(246,181,30,0.55)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[0_8px_20px_-18px_rgba(60,45,20,0.28)]'
      }`}
    >
      {/* Brand color left accent bar */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1.5"
        style={{ backgroundColor: quote.color }}
      />

      <div className="min-w-0 flex-1 pl-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
            #{rank}
          </span>
          <h3 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
            {quote.name}
          </h3>
          {isCheapest && (
            <span className="inline-flex items-center rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[#7A4D00] dark:text-[var(--accent)]">
              Best price
            </span>
          )}
          {isFastest && (
            <span className="inline-flex items-center rounded-md border border-[var(--fastest-border)] bg-[var(--fastest-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--fastest-text)]">
              Fastest pickup
            </span>
          )}
        </div>

        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
          <span>{VEHICLE_LABELS[quote.vehicle]}</span>
          <span aria-hidden="true">·</span>
          <span>{quote.distanceKm.toFixed(1)} km</span>
          <span aria-hidden="true">·</span>
          <span>{quote.durationMin} min trip</span>
          {quote.surgeMultiplier === 1 &&
            (quote.id === 'namma-yatri-auto' || quote.id === 'blusmart-ev') && (
              <>
                <span aria-hidden="true">·</span>
                <span>No surge</span>
              </>
            )}
          {quote.surgeMultiplier < 1 && (
            <>
              <span aria-hidden="true">·</span>
              <span>Bargain est.</span>
            </>
          )}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 pl-2 pt-2 border-t border-[var(--border-subtle)] sm:border-t-0 sm:pt-0 sm:pl-0 sm:justify-end sm:gap-4 shrink-0">
        <div className="text-left sm:text-right">
          <div className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] tabular-nums">
            ₹{displayedFare}
          </div>
          <div className="mt-0.5 text-xs font-medium text-[var(--text-secondary)] tabular-nums">
            {quote.eta} min pickup
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPayRide(quote)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#14161B] px-3 text-xs font-bold text-white whitespace-nowrap hover:bg-[#23262F] transition-colors"
          >
            <CreditCard className="h-3.5 w-3.5 text-[#F6B51E]" aria-hidden="true" />
            <span>Pay ₹{quote.fare}</span>
          </button>

          <a
            href={quote.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Book ${quote.brand} on ${quote.brand}'s own app or website (opens in a new tab)`}
            title={`Opens ${quote.brand}'s own site/app to complete booking`}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold whitespace-nowrap transition-[filter,border-color,background-color] ${
              isCheapest
                ? 'bg-[#FFB238] text-[#14161B] shadow-[0_10px_20px_-12px_rgba(246,181,30,0.75)] hover:brightness-105'
                : 'border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] hover:border-[var(--text-primary)]/40 hover:bg-[var(--bg-surface)]'
            }`}
          >
            <span>Book {quote.brand}</span>
            <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
          </a>
        </div>
      </div>
    </motion.li>
  );
}
