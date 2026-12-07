import { SortMode, TripMetrics } from '../lib/fareEngine';

interface SortFilterBarProps {
  sortMode: SortMode;
  onSortChange: (mode: SortMode) => void;
  resultCount: number;
  trip: TripMetrics;
  cityName: string;
}

export function SortFilterBar({
  sortMode,
  onSortChange,
  resultCount,
  trip,
  cityName,
}: SortFilterBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs sm:text-sm text-[var(--text-secondary)] tabular-nums">
        <span className="font-semibold text-[var(--text-primary)]">
          {resultCount} {resultCount === 1 ? 'ride' : 'rides'}
        </span>{' '}
        in {cityName} · {trip.distanceKm.toFixed(1)} km · ~{trip.durationMin} min
      </p>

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
