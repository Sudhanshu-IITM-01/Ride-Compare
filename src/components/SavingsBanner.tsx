import { computeSavings, RideQuote } from '../lib/fareEngine';
import { useCountUp } from '../lib/useCountUp';

interface SavingsBannerProps {
  quotes: RideQuote[];
  searchId: number;
}

export function SavingsBanner({ quotes, searchId }: SavingsBannerProps) {
  const { savingsAmount, cheapestQuote } = computeSavings(quotes);
  const animatedSavings = useCountUp(savingsAmount, searchId);

  if (!cheapestQuote) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3.5 sm:px-5 shadow-[0_10px_24px_-18px_rgba(60,45,20,0.28)]">
      {savingsAmount > 0 ? (
        <p className="text-sm sm:text-base font-medium text-[#14161B] dark:text-[var(--text-primary)]">
          You could save{' '}
          <span className="inline-flex items-center rounded-md bg-[#14161B] px-2 py-0.5 font-display font-bold text-[#F6B51E] tabular-nums">
            ₹{animatedSavings}
          </span>{' '}
          by choosing{' '}
          <span className="font-semibold">
            {cheapestQuote.name}
          </span>
        </p>
      ) : (
        <p className="text-sm sm:text-base font-medium text-[#14161B] dark:text-[var(--text-primary)]">
          Best estimate:{' '}
          <span className="font-semibold">{cheapestQuote.name}</span> at{' '}
          <span className="inline-flex items-center rounded-md bg-[#14161B] px-2 py-0.5 font-display font-bold text-[#F6B51E] tabular-nums">
            ₹{cheapestQuote.fare}
          </span>
        </p>
      )}
    </div>
  );
}
