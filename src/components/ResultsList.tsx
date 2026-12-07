import { motion, useReducedMotion } from 'framer-motion';
import { RideQuote } from '../lib/fareEngine';
import { RideRow } from './RideRow';

interface ResultsListProps {
  quotes: RideQuote[];
  searchId: number;
  onPayRide: (quote: RideQuote) => void;
}

export function ResultsList({ quotes, searchId, onPayRide }: ResultsListProps) {
  const prefersReducedMotion = useReducedMotion();

  if (quotes.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-8 text-center text-sm text-[var(--text-secondary)]">
        No rides match this vehicle filter. Try switching to All vehicles.
      </div>
    );
  }

  let cheapestId = quotes[0].id;
  let minFare = quotes[0].fare;
  let fastestId = quotes[0].id;
  let minEta = quotes[0].eta;

  for (const quote of quotes) {
    if (quote.fare < minFare) {
      minFare = quote.fare;
      cheapestId = quote.id;
    }
    if (quote.eta < minEta) {
      minEta = quote.eta;
      fastestId = quote.id;
    }
  }

  return (
    <div className="space-y-3">
      <motion.ul
        key={searchId}
        initial={prefersReducedMotion ? false : 'hidden'}
        animate="visible"
        variants={
          prefersReducedMotion
            ? undefined
            : {
                hidden: {},
                visible: {
                  transition: {
                    staggerChildren: 0.04,
                  },
                },
              }
        }
        className="flex flex-col gap-2.5 list-none p-0 m-0"
        aria-label="Estimated ride fares"
      >
        {quotes.map((quote, index) => (
          <RideRow
            key={quote.id}
            quote={quote}
            rank={index + 1}
            isCheapest={quote.id === cheapestId}
            isFastest={quote.id === fastestId}
            searchId={searchId}
            onPayRide={onPayRide}
          />
        ))}
      </motion.ul>

      <p className="text-xs leading-relaxed text-[var(--text-secondary)] px-1">
        Booking happens on the provider&apos;s own app — pickup and drop may
        need to be re-entered there, since we don&apos;t have access to their
        private booking APIs.
      </p>
    </div>
  );
}
