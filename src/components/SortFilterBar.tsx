import { Bookmark, Check } from 'lucide-react';
import { SortMode, TripMetrics } from '../lib/fareEngine';

interface SortFilterBarProps {
  sortMode: SortMode;
  onSortChange: (mode: SortMode) => void;
  resultCount: number;
  trip: TripMetrics;
  cityName: string;
  isTripSaved: boolean;
  onSaveTrip: () => void;
}

export function SortFilterBar({
  sortMode,
  onSortChange,
  resultCount,
  trip,
  cityName,
  isTripSaved,
  onSaveTrip,
}: SortFilterBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2.5">
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] tabular-nums">
          <span className="font-semibold text-[var(--text-primary)]">
            {resultCount} {resultCount === 1 ? 'ride' : 'rides'}
          </span>{' '}
          in {cityName} · {trip.distanceKm.toFixed(1)} km · ~{trip.durationMin} min
        </p>

        <button
          type="button"
          onClick={onSaveTrip}
          disabled={isTripSaved}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
            isTripSaved
              ? 'border-[#F6B51E] bg-[#FDEFC8] text-[#14161B]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[#F6B51E]'
          }`}
        >
          {isTripSaved ? (
            <>
              <Check className="h-3 w-3" aria-hidden="true" />
              Saved
            </>
          ) : (
            <>
              <Bookmark className="h-3 w-3" aria-hidden="true" />
              Save trip
            </>
          )}
        </button>
      </div>

      <div
        role="group"
        aria-label="Sort rides"
        className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 self-start sm:self-auto shadow-[0_6px_18px_-14px_rgba(60,45,20,0.3)]"
      >
        <button
          type="button"
          onClick={() => onSortChange('cheapest')}
          aria-pressed={sortMode === 'cheapest'}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            sortMode === 'cheapest'
              ? 'bg-[var(--accent-bg)] text-[var(--accent-text-on-bg)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Cheapest
        </button>
        <button
          type="button"
          onClick={() => onSortChange('fastest')}
          aria-pressed={sortMode === 'fastest'}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            sortMode === 'fastest'
              ? 'bg-[var(--accent-bg)] text-[var(--accent-text-on-bg)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Fastest pickup
        </button>
      </div>
    </div>
  );
}
