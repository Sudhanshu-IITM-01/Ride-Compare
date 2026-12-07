import {
  PROVIDER_BOOKING_LINKS,
  PROVIDERS,
  ProviderConfig,
  VehicleFilter,
  VehicleType,
} from './providers';

export interface TripMetrics {
  distanceKm: number;
  durationMin: number;
}

export interface RideQuote {
  id: string;
  name: string;
  brand: string;
  vehicle: VehicleType;
  color: string;
  bookingUrl: string;
  fare: number;
  eta: number;
  surgeMultiplier: number;
  distanceKm: number;
  durationMin: number;
}

export type SortMode = 'cheapest' | 'fastest';

export interface FareEstimateRequest {
  pickup: string;
  drop: string;
  cityFactor: number;
  vehicleFilter?: VehicleFilter;
}

/**
 * Contract for a fare estimation backend/adapter.
 * Currently backed by the local deterministic formula; can later be swapped
 * for a Node/Express API client without changing UI components.
 */
export interface FareEngineAdapter {
  estimateFares(request: FareEstimateRequest): RideQuote[];
}

/**
 * Deterministic djb2 string hash returning an unsigned 32-bit integer.
 */
export function djb2Hash(input: string): number {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function normalizeLocation(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function roundToNearest5(value: number): number {
  return Math.round(value / 5) * 5;
}

/**
 * Derives deterministic trip distance and duration from pickup and drop strings.
 */
export function deriveTrip(pickup: string, drop: string): TripMetrics {
  const cleanPickup = normalizeLocation(pickup);
  const cleanDrop = normalizeLocation(drop);

  const hash = djb2Hash(`${cleanPickup}::${cleanDrop}`);
  const hash2 = djb2Hash(`${cleanDrop}::${cleanPickup}::avgSpeed`);

  const distanceKm = 2 + (hash % 200) / 10;
  const avgSpeedKmph = 16 + (hash2 % 120) / 10;
  const durationMin = Math.round((distanceKm / avgSpeedKmph) * 60);

  return {
    distanceKm,
    durationMin,
  };
}

function deriveProviderQuote(
  provider: ProviderConfig,
  pickup: string,
  drop: string,
  cityFactor: number,
  trip: TripMetrics
): RideQuote {
  const cleanPickup = normalizeLocation(pickup);
  const cleanDrop = normalizeLocation(drop);

  const surgeSeed = djb2Hash(`${provider.id}::${cleanPickup}::${cleanDrop}::surge`);
  const etaSeed = djb2Hash(`${provider.id}::${cleanPickup}::${cleanDrop}::eta`);

  const [minSurge, maxSurge] = provider.surgeRange;
  const surgeFraction = (surgeSeed % 1000) / 999;
  const surgeMultiplier =
    minSurge === maxSurge
      ? minSurge
      : Number((minSurge + surgeFraction * (maxSurge - minSurge)).toFixed(2));

  const rawFare =
    (provider.baseFare * cityFactor +
      provider.perKmRate * trip.distanceKm +
      provider.perMinRate * trip.durationMin) *
    surgeMultiplier;

  const fare = roundToNearest5(rawFare);
  const eta = provider.etaBaseMin + (etaSeed % provider.etaSpanMin);
  const bookingUrl = PROVIDER_BOOKING_LINKS[provider.brand]?.url ?? '#';

  return {
    id: provider.id,
    name: provider.name,
    brand: provider.brand,
    vehicle: provider.vehicle,
    color: provider.color,
    bookingUrl,
    fare,
    eta,
    surgeMultiplier,
    distanceKm: trip.distanceKm,
    durationMin: trip.durationMin,
  };
}

/**
 * Computes deterministic ride fare estimates across configured providers.
 */
export function computeFares(
  pickup: string,
  drop: string,
  cityFactor: number,
  vehicleFilter: VehicleFilter = 'all'
): RideQuote[] {
  const trip = deriveTrip(pickup, drop);
  const filteredProviders =
    vehicleFilter === 'all'
      ? PROVIDERS
      : PROVIDERS.filter((provider) => provider.vehicle === vehicleFilter);

  return filteredProviders.map((provider) =>
    deriveProviderQuote(provider, pickup, drop, cityFactor, trip)
  );
}

/**
 * Pure helper to filter and sort already-computed quotes without re-running estimation.
 */
export function filterAndSortQuotes(
  quotes: RideQuote[],
  vehicleFilter: VehicleFilter,
  sortMode: SortMode
): RideQuote[] {
  const filtered =
    vehicleFilter === 'all'
      ? quotes
      : quotes.filter((quote) => quote.vehicle === vehicleFilter);

  return [...filtered].sort((a, b) => {
    if (sortMode === 'fastest') {
      if (a.eta !== b.eta) return a.eta - b.eta;
      return a.fare - b.fare;
    }
    if (a.fare !== b.fare) return a.fare - b.fare;
    return a.eta - b.eta;
  });
}

export interface SavingsSummary {
  savingsAmount: number;
  cheapestQuote: RideQuote | null;
  highestFare: number;
}

/**
 * Computes how much the user saves by picking the cheapest option in the current view.
 */
export function computeSavings(quotes: RideQuote[]): SavingsSummary {
  if (quotes.length === 0) {
    return { savingsAmount: 0, cheapestQuote: null, highestFare: 0 };
  }

  let cheapestQuote = quotes[0];
  let highestFare = quotes[0].fare;

  for (const quote of quotes) {
    if (
      quote.fare < cheapestQuote.fare ||
      (quote.fare === cheapestQuote.fare && quote.eta < cheapestQuote.eta)
    ) {
      cheapestQuote = quote;
    }
    if (quote.fare > highestFare) {
      highestFare = quote.fare;
    }
  }

  return {
    savingsAmount: Math.max(0, highestFare - cheapestQuote.fare),
    cheapestQuote,
    highestFare,
  };
}

export const localFareEngine: FareEngineAdapter = {
  estimateFares({ pickup, drop, cityFactor, vehicleFilter = 'all' }) {
    return computeFares(pickup, drop, cityFactor, vehicleFilter);
  },
};
