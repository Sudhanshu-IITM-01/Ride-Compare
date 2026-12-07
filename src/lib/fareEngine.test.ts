import { describe, expect, it } from 'vitest';
import {
  computeFares,
  computeSavings,
  deriveTrip,
  filterAndSortQuotes,
} from './fareEngine';
import { CITIES, PROVIDERS } from './providers';
import { getPlaceSuggestions } from './cityPlaces';
import {
  generateBookingRef,
  generatePickupOtp,
  generateTestPaymentRef,
  validateTopUpAmount,
  validateUpiId,
} from './rideStore';
import { isNotFoundPath } from '../components/ui/page-not-found';

describe('fareEngine', () => {
  it('derives deterministic trip distance and duration in expected ranges', () => {
    const trip1 = deriveTrip('Indiranagar', 'Koramangala');
    const trip2 = deriveTrip('Indiranagar', 'Koramangala');
    const tripTrimmed = deriveTrip('  indiranagar ', 'koramangala  ');

    expect(trip1).toEqual(trip2);
    expect(trip1).toEqual(tripTrimmed);
    expect(trip1.distanceKm).toBeGreaterThanOrEqual(2);
    expect(trip1.distanceKm).toBeLessThan(22);
    expect(trip1.durationMin).toBeGreaterThanOrEqual(4);
  });

  it('computes 9 deterministic quotes when vehicle filter is all', () => {
    const quotesA = computeFares('Bandra West', 'BKC', 1.15, 'all');
    const quotesB = computeFares('Bandra West', 'BKC', 1.15, 'all');

    expect(quotesA).toHaveLength(9);
    expect(quotesA).toEqual(quotesB);

    for (const quote of quotesA) {
      const config = PROVIDERS.find((p) => p.id === quote.id)!;
      expect(quote.fare % 5).toBe(0);
      expect(quote.eta).toBeGreaterThanOrEqual(config.etaBaseMin);
      expect(quote.eta).toBeLessThan(config.etaBaseMin + config.etaSpanMin);
      expect(quote.surgeMultiplier).toBeGreaterThanOrEqual(config.surgeRange[0]);
      expect(quote.surgeMultiplier).toBeLessThanOrEqual(config.surgeRange[1]);
    }
  });

  it('enforces no surge on Namma Yatri Auto and BluSmart EV', () => {
    const quotes = computeFares('MG Road', 'Whitefield', 1.1, 'all');
    const namma = quotes.find((q) => q.id === 'namma-yatri-auto');
    const blusmart = quotes.find((q) => q.id === 'blusmart-ev');

    expect(namma?.surgeMultiplier).toBe(1);
    expect(blusmart?.surgeMultiplier).toBe(1);
  });

  it('filters by vehicle type and sorts by cheapest or fastest', () => {
    const allQuotes = computeFares('Hitech City', 'Gachibowli', 1.0, 'all');

    const autosCheapest = filterAndSortQuotes(allQuotes, 'auto', 'cheapest');
    expect(autosCheapest).toHaveLength(3);
    expect(autosCheapest.every((q) => q.vehicle === 'auto')).toBe(true);
    expect(autosCheapest[0].fare).toBeLessThanOrEqual(autosCheapest[1].fare);

    const allFastest = filterAndSortQuotes(allQuotes, 'all', 'fastest');
    expect(allFastest).toHaveLength(9);
    for (let i = 1; i < allFastest.length; i += 1) {
      expect(allFastest[i - 1].eta).toBeLessThanOrEqual(allFastest[i].eta);
    }
  });

  it('computes accurate savings against highest fare in filtered set', () => {
    const allQuotes = computeFares('T Nagar', 'Velachery', 0.95, 'all');
    const sorted = filterAndSortQuotes(allQuotes, 'all', 'cheapest');
    const savings = computeSavings(sorted);

    expect(savings.cheapestQuote?.id).toBe(sorted[0].id);
    expect(savings.highestFare).toBe(sorted[sorted.length - 1].fare);
    expect(savings.savingsAmount).toBe(
      sorted[sorted.length - 1].fare - sorted[0].fare
    );
  });

  it('attaches valid provider booking URLs to every quote', () => {
    const quotes = computeFares('Indiranagar', 'Koramangala', 1.1, 'all');
    const urlByBrand = Object.fromEntries(quotes.map((q) => [q.brand, q.bookingUrl]));

    expect(urlByBrand.Uber).toBe('https://m.uber.com/ul/');
    expect(urlByBrand.Ola).toBe('https://www.olacabs.com');
    expect(urlByBrand.Rapido).toBe('https://rapido.bike');
    expect(urlByBrand['Namma Yatri']).toBe('https://nammayatri.in');
    expect(urlByBrand.inDrive).toBe('https://indrive.com');
    expect(urlByBrand.BluSmart).toBe('https://blusmart.com');
  });

  it('suggests city-specific places starting with typed prefix', () => {
    const hydKari = getPlaceSuggestions('hyderabad', 'kari');
    expect(hydKari[0]).toBe('Karimnagar Bus Stand');

    const hydKar = getPlaceSuggestions('hyderabad', 'kar');
    expect(hydKar).toEqual([
      'Karimnagar Bus Stand',
      'Karkhana',
      'Karmanghat',
      'Karwan',
    ]);

    const blrInd = getPlaceSuggestions('bengaluru', 'ind');
    expect(blrInd[0]).toBe('Indiranagar Metro Station');
  });

  it('defines short airport/city codes for every supported city', () => {
    expect(CITIES.find((c) => c.id === 'hyderabad')?.code).toBe('HYD');
    expect(CITIES.find((c) => c.id === 'bengaluru')?.code).toBe('BLR');
    expect(new Set(CITIES.map((c) => c.code)).size).toBe(CITIES.length);
  });

  it('validates UPI IDs, wallet top-up bounds, and generates booking refs/OTPs', () => {
    expect(validateUpiId('success@razorpay')).toBe(true);
    expect(validateUpiId('rider.01@okaxis')).toBe(true);
    expect(validateUpiId('invalidupi')).toBe(false);
    expect(validateUpiId('a@b')).toBe(false);

    expect(validateTopUpAmount(100)).toBe(true);
    expect(validateTopUpAmount(5)).toBe(false);
    expect(validateTopUpAmount(100.5)).toBe(false);
    expect(validateTopUpAmount(20000)).toBe(false);

    expect(generateBookingRef()).toMatch(/^RC-\d{4}-\d{4}$/);
    expect(generatePickupOtp()).toMatch(/^\d{4}$/);
    expect(generateTestPaymentRef('upi')).toMatch(/^pay_upi_[A-Z0-9]+$/);
  });

  it('flags unknown URL paths for the 404 NotFoundPage while keeping root routes', () => {
    expect(isNotFoundPath('/')).toBe(false);
    expect(isNotFoundPath('/index.html')).toBe(false);
    expect(isNotFoundPath('/404')).toBe(true);
    expect(isNotFoundPath('/some-missing-route/')).toBe(true);
  });
});
