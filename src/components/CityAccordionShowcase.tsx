import { useMemo } from 'react';
import { Bike, Car, CarFront, MapPin } from 'lucide-react';
import { CITY_PLACES } from '../lib/cityPlaces';
import {
  deriveTrip,
  filterAndSortQuotes,
  localFareEngine,
} from '../lib/fareEngine';
import { CITIES } from '../lib/providers';

interface CityAccordionShowcaseProps {
  cityId: string;
  onSelectCityAndRoute: (cityId: string, pickup: string, drop: string) => void;
}

export function CityAccordionShowcase({
  cityId,
  onSelectCityAndRoute,
}: CityAccordionShowcaseProps) {
  const cityCards = useMemo(() => {
    return CITIES.map((city) => {
      const defaults = CITY_PLACES[city.id] ?? CITY_PLACES.bengaluru;
      const samplePickup =
        defaults.pickupPlaceholder.replace(/^e\.g\.\s*/i, '') ||
        defaults.places[0];
      const sampleDrop =
        defaults.dropPlaceholder.replace(/^e\.g\.\s*/i, '') ||
        defaults.places[1];
      const trip = deriveTrip(samplePickup, sampleDrop);
      const all = localFareEngine.estimateFares({
        pickup: samplePickup,
        drop: sampleDrop,
        cityFactor: city.factor,
        vehicleFilter: 'all',
      });
      const bestBike = filterAndSortQuotes(all, 'bike', 'cheapest')[0];
      const bestAuto = filterAndSortQuotes(all, 'auto', 'cheapest')[0];
      const bestCar = filterAndSortQuotes(all, 'car', 'cheapest')[0];

      return {
        city,
        samplePickup,
        sampleDrop,
        trip,
        bestBike,
        bestAuto,
        bestCar,
      };
    });
  }, []);

  return (
    <section
      id="city-accordion"
      aria-label="7 Indian Cities Explorer"
      className="mx-auto max-w-[1080px] scroll-mt-28 px-4 pb-10 sm:px-8"
    >
      <div className="rounded-3xl border border-[#2A2D36] bg-[#14161B] p-5 sm:p-7 text-[#F8F5EE] shadow-[0_28px_60px_-30px_rgba(20,22,27,0.65)]">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#242730] px-3 py-1 text-[11px] font-bold tracking-wider uppercase text-[#F6B51E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F6B51E]" aria-hidden="true" />
              7 Indian Cities
            </span>
            <h2 className="font-display mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Where RideCompare tunes every rupee
            </h2>
          </div>
          <p className="max-w-sm text-xs sm:text-sm text-[#B8BCC6]">
            Select or hover any city strip to inspect local base pricing and load a sample commute straight into the calculator.
          </p>
        </div>

        {/* 7 Expanding Accordion Columns on Desktop, Interactive Stack on Mobile */}
        <div className="flex flex-col gap-2 md:h-[290px] md:flex-row">
          {cityCards.map(
            ({ city, samplePickup, sampleDrop, trip, bestBike, bestAuto, bestCar }) => {
              const isExpanded = city.id === cityId;
              return (
                <div
                  key={city.id}
                  onMouseEnter={() => {
                    if (!isExpanded) {
                      onSelectCityAndRoute(city.id, '', '');
                    }
                  }}
                  onClick={() => {
                    if (!isExpanded) {
                      onSelectCityAndRoute(city.id, '', '');
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCityAndRoute(city.id, '', '');
                    }
                  }}
                  aria-expanded={isExpanded}
                  className={`relative overflow-hidden rounded-2xl border transition-all duration-500 cursor-pointer ${
                    isExpanded
                      ? 'md:flex-[3.4] border-[#F6B51E] bg-[#1E2129] p-4 sm:p-5'
                      : 'md:flex-[0.65] border-[#2A2D36] bg-[#191B22] p-3 hover:border-[#F6B51E]/60'
                  }`}
                >
                  {/* Decorative stylized grid pattern inside expanded card */}
                  {isExpanded && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 180 180"
                      className="pointer-events-none absolute -right-4 -top-4 h-40 w-40 opacity-15"
                      fill="none"
                    >
                      <g stroke="#F6B51E" strokeWidth="1.5">
                        <line x1="20" y1="0" x2="20" y2="180" />
                        <line x1="70" y1="0" x2="70" y2="180" />
                        <line x1="120" y1="0" x2="120" y2="180" />
                        <line x1="0" y1="40" x2="180" y2="40" />
                        <line x1="0" y1="100" x2="180" y2="100" />
                        <line x1="0" y1="150" x2="180" y2="150" />
                      </g>
                      <circle cx="70" cy="100" r="6" fill="#F6B51E" />
                    </svg>
                  )}

                  {isExpanded ? (
                    <div className="relative z-10 flex h-full flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-[#F6B51E] px-2.5 py-0.5 text-[11px] font-extrabold text-[#14161B]">
                            {city.code}
                          </span>
                          <span className="text-xs font-semibold text-[#F6B51E] tabular-nums">
                            {city.factor.toFixed(2)}× local rate
                          </span>
                        </div>

                        <h3 className="font-display mt-3 text-2xl font-extrabold text-white">
                          {city.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-[#C8CCD6]">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#F6B51E]" aria-hidden="true" />
                          <span className="truncate">
                            {samplePickup} → {sampleDrop} ({trip.distanceKm.toFixed(1)} km)
                          </span>
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-xl bg-[#14161B] px-2.5 py-2">
                          <div className="flex items-center gap-1 text-[10.5px] text-[#9EA3AE]">
                            <Bike className="h-3 w-3 text-[#F6B51E]" aria-hidden="true" />
                            Bike
                          </div>
                          <p className="mt-0.5 font-display text-sm font-bold text-white tabular-nums">
                            ₹{bestBike?.fare ?? 65}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#14161B] px-2.5 py-2">
                          <div className="flex items-center gap-1 text-[10.5px] text-[#9EA3AE]">
                            <Car className="h-3 w-3 text-[#F6B51E]" aria-hidden="true" />
                            Auto
                          </div>
                          <p className="mt-0.5 font-display text-sm font-bold text-white tabular-nums">
                            ₹{bestAuto?.fare ?? 85}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#14161B] px-2.5 py-2">
                          <div className="flex items-center gap-1 text-[10.5px] text-[#9EA3AE]">
                            <CarFront className="h-3 w-3 text-[#F6B51E]" aria-hidden="true" />
                            Car
                          </div>
                          <p className="mt-0.5 font-display text-sm font-bold text-white tabular-nums">
                            ₹{bestCar?.fare ?? 110}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-[#9EA3AE]">
                          Synced with phone preview
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCityAndRoute(city.id, samplePickup, sampleDrop);
                            document
                              .getElementById('fare-calculator')
                              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          className="rounded-xl bg-[#FFB238] px-3.5 py-2 text-xs font-bold text-[#14161B] hover:brightness-105 transition-[filter]"
                        >
                          Load route in calculator
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Collapsed Strip */
                    <div className="flex h-full items-center justify-between md:flex-col md:py-1">
                      <span className="text-[10.5px] font-bold tracking-wider text-[#F6B51E]">
                        {city.code}
                      </span>
                      <span className="font-display text-sm font-bold text-white md:-rotate-90 md:whitespace-nowrap">
                        {city.name}
                      </span>
                      <span className="text-[10.5px] font-medium text-[#9EA3AE] tabular-nums">
                        {city.factor.toFixed(2)}×
                      </span>
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      </div>
    </section>
  );
}
