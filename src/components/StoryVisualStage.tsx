import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUp,
  Check,
  Clock,
  Flame,
  MapPin,
  Navigation,
  Sparkles,
  Zap,
} from 'lucide-react';
import { CITY_PLACES } from '../lib/cityPlaces';
import {
  computeSavings,
  deriveTrip,
  filterAndSortQuotes,
  localFareEngine,
} from '../lib/fareEngine';
import { CITIES, VehicleFilter } from '../lib/providers';

interface StoryVisualStageProps {
  chapterIndex: number;
  cityId: string;
  pickup: string;
  drop: string;
  onSelectCity: (cityId: string) => void;
  onApplyPreset: (pickup: string, drop: string) => void;
  onJumpToCalculator: () => void;
}

const VEHICLE_TABS: { id: VehicleFilter; label: string }[] = [
  { id: 'all', label: 'All (9)' },
  { id: 'bike', label: 'Bike' },
  { id: 'auto', label: 'Auto' },
  { id: 'car', label: 'Car' },
];

export function StoryVisualStage({
  chapterIndex,
  cityId,
  pickup,
  drop,
  onSelectCity,
  onApplyPreset,
  onJumpToCalculator,
}: StoryVisualStageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [stageVehicle, setStageVehicle] = useState<VehicleFilter>('all');
  const [peakRush, setPeakRush] = useState(false);

  const selectedCity = useMemo(
    () => CITIES.find((c) => c.id === cityId) ?? CITIES[0],
    [cityId]
  );

  const cityDefaults = CITY_PLACES[cityId] ?? CITY_PLACES.bengaluru;
  const routePresets = useMemo(() => {
    const p = cityDefaults.places;
    return [
      {
        label: 'Metro hop',
        pickup: p[0] ?? 'Pickup',
        drop: p[1] ?? 'Drop',
      },
      {
        label: 'Work commute',
        pickup: p[2] ?? p[0] ?? 'Pickup',
        drop: p[4] ?? p[1] ?? 'Drop',
      },
      {
        label: 'Cross-town',
        pickup: p[1] ?? p[0] ?? 'Pickup',
        drop: p[p.length - 1] ?? 'Drop',
      },
    ];
  }, [cityDefaults.places]);

  const activePickup =
    pickup.trim() ||
    cityDefaults.pickupPlaceholder.replace(/^e\.g\.\s*/i, '') ||
    cityDefaults.places[0];
  const activeDrop =
    drop.trim() ||
    cityDefaults.dropPlaceholder.replace(/^e\.g\.\s*/i, '') ||
    cityDefaults.places[1];

  const trip = useMemo(
    () => deriveTrip(activePickup, activeDrop),
    [activePickup, activeDrop]
  );

  const allQuotes = useMemo(() => {
    const base = localFareEngine.estimateFares({
      pickup: activePickup,
      drop: activeDrop,
      cityFactor: selectedCity.factor,
      vehicleFilter: 'all',
    });
    if (!peakRush) return base;

    // Simulate rush-hour demand surge while keeping fixed-rate Namma Yatri & BluSmart steady
    return base.map((q) => {
      const fixedRate = q.id === 'namma-yatri-auto' || q.id === 'blusmart-ev';
      if (fixedRate) return q;
      const factor = q.brand === 'inDrive' ? 1.15 : 1.35;
      return {
        ...q,
        fare: Math.round((q.fare * factor) / 5) * 5,
        surgeMultiplier: Number((q.surgeMultiplier * factor).toFixed(2)),
      };
    });
  }, [activePickup, activeDrop, selectedCity.factor, peakRush]);

  const rankedFiltered = useMemo(
    () => filterAndSortQuotes(allQuotes, stageVehicle, 'cheapest').slice(0, 6),
    [allQuotes, stageVehicle]
  );

  const maxVisibleFare = useMemo(
    () => Math.max(...rankedFiltered.map((q) => q.fare), 1),
    [rankedFiltered]
  );

  const cityComparison = useMemo(() => {
    return CITIES.map((c) => {
      const quotes = filterAndSortQuotes(
        localFareEngine.estimateFares({
          pickup: activePickup,
          drop: activeDrop,
          cityFactor: c.factor,
          vehicleFilter: 'all',
        }),
        'all',
        'cheapest'
      );
      const cheapest = quotes[0]?.fare ?? 60;
      const highest = quotes[quotes.length - 1]?.fare ?? 200;
      return {
        city: c,
        cheapest,
        highest,
      };
    });
  }, [activePickup, activeDrop]);

  const maxCityFare = useMemo(
    () => Math.max(...cityComparison.map((item) => item.cheapest), 1),
    [cityComparison]
  );

  const allSorted = useMemo(
    () => filterAndSortQuotes(allQuotes, 'all', 'cheapest'),
    [allQuotes]
  );
  const bestOverall = allSorted[0];
  const worstOverall = allSorted[allSorted.length - 1];
  const savingsSummary = useMemo(() => computeSavings(allSorted), [allSorted]);
  const savingsAmount = savingsSummary.savingsAmount;
  const savingsPct =
    worstOverall && worstOverall.fare > 0
      ? Math.round((savingsAmount / worstOverall.fare) * 100)
      : 0;

  const safeIdx = Math.min(Math.max(chapterIndex, 0), 3);

  const stageTitles = [
    'Chapter 01 · Live route canvas',
    'Chapter 02 · Live fare ladder',
    'Chapter 03 · 7-city price radar',
    'Chapter 04 · Trip savings finale',
  ];

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-[0_26px_54px_-28px_rgba(60,45,20,0.38)]">
      {/* Stage header */}
      <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-[#F6B51E]"
          />
          {stageTitles[safeIdx]}
        </span>
        <span className="rounded-full bg-[#FDEFC8] px-2.5 py-0.5 text-[10.5px] font-bold text-[#14161B] tabular-nums">
          {selectedCity.code} · {selectedCity.factor.toFixed(2)}×
        </span>
      </div>

      {/* CHAPTER 1: Route Canvas + Presets */}
      {safeIdx === 0 && (
        <motion.div
          key="story-stage-0"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
          className="space-y-3.5"
        >
            {/* Stylized Mini Map Canvas */}
            <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--app-block)] p-3.5">
              <svg
                viewBox="0 0 320 120"
                className="h-[104px] w-full overflow-visible"
                aria-hidden="true"
              >
                {/* Decorative street grid */}
                <g stroke="var(--map-road)" strokeWidth="5" strokeOpacity="0.85">
                  <line x1="0" y1="32" x2="320" y2="18" />
                  <line x1="0" y1="86" x2="320" y2="72" />
                  <line x1="70" y1="0" x2="88" y2="120" />
                  <line x1="175" y1="0" x2="195" y2="120" />
                  <line x1="265" y1="0" x2="280" y2="120" />
                </g>

                {/* Base dotted route */}
                <path
                  d="M 46 86 C 102 24, 210 26, 272 52"
                  fill="none"
                  stroke="var(--text-primary)"
                  strokeOpacity="0.24"
                  strokeWidth="3"
                  strokeDasharray="4 6"
                  strokeLinecap="round"
                />

                {/* Animated drawing amber route */}
                <motion.path
                  key={`${activePickup}-${activeDrop}`}
                  d="M 46 86 C 102 24, 210 26, 272 52"
                  fill="none"
                  stroke="#F6B51E"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray="1"
                  initial={
                    prefersReducedMotion
                      ? { strokeDashoffset: 0 }
                      : { strokeDashoffset: 1 }
                  }
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />

                {/* Pickup Pin */}
                <g transform="translate(46, 86)">
                  <circle r="8" fill="#14161B" />
                  <circle r="3.5" fill="#F6B51E" />
                </g>

                {/* Drop Pin */}
                <g transform="translate(272, 52)">
                  <circle r="8" fill="#FFFFFF" stroke="#14161B" strokeWidth="2.5" />
                  <circle r="3" fill="#14161B" />
                </g>
              </svg>

              {/* Live Pin Pills */}
              <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex max-w-[48%] items-center gap-1.5 rounded-lg bg-[var(--bg-surface)] px-2 py-1 font-semibold text-[var(--text-primary)] shadow-sm">
                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{activePickup}</span>
                </span>
                <span className="inline-flex max-w-[48%] items-center gap-1.5 rounded-lg bg-[var(--bg-surface)] px-2 py-1 font-semibold text-[var(--text-primary)] shadow-sm">
                  <Navigation className="h-3 w-3 shrink-0 text-[#F6B51E]" aria-hidden="true" />
                  <span className="truncate">{activeDrop}</span>
                </span>
              </div>
            </div>

            {/* Try Preset Commutes for Current City */}
            <div>
              <p className="mb-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                Tap a {selectedCity.name} sample trip:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {routePresets.map((preset) => {
                  const isCurrent =
                    activePickup === preset.pickup && activeDrop === preset.drop;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => onApplyPreset(preset.pickup, preset.drop)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        isCurrent
                          ? 'border-[#14161B] bg-[#FDEFC8] text-[#14161B]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] hover:border-[#F6B51E]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Computed locally
              </span>
              <span className="font-bold text-[var(--text-primary)] tabular-nums">
                {trip.distanceKm.toFixed(1)} km · ~{trip.durationMin} min
              </span>
            </div>
          </motion.div>
        )}

        {/* CHAPTER 2: Interactive Ranked Fare Race + Surge Simulation */}
        {safeIdx === 1 && (
          <motion.div
            key="story-stage-1"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            className="space-y-3"
          >
            {/* Interactive vehicle filter + peak rush simulator */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {VEHICLE_TABS.map((tab) => {
                  const active = stageVehicle === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStageVehicle(tab.id)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#14161B] text-white'
                          : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setPeakRush((prev) => !prev)}
                aria-pressed={peakRush}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                  peakRush
                    ? 'border-[#F6B51E] bg-[#FDEFC8] text-[#14161B]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Flame className="h-3 w-3" aria-hidden="true" />
                {peakRush ? 'Peak 1.35× ON' : 'Simulate Peak'}
              </button>
            </div>

            {/* Proportional Fare Ladder */}
            <div className="space-y-1.5">
              {rankedFiltered.map((q, i) => {
                const barWidth = Math.max(22, Math.round((q.fare / maxVisibleFare) * 100));
                const isFixed =
                  q.id === 'namma-yatri-auto' || q.id === 'blusmart-ev';
                return (
                  <motion.div
                    layout={!prefersReducedMotion}
                    key={q.id}
                    className={`rounded-xl border px-3 py-2 text-xs ${
                      i === 0
                        ? 'border-[#F6B51E] bg-[#FDEFC8]/65 dark:bg-[#FFB238]/15'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10.5px] font-bold text-[var(--text-secondary)] tabular-nums">
                          #{i + 1}
                        </span>
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: q.color }}
                        />
                        <span className="truncate font-semibold text-[var(--text-primary)]">
                          {q.name}
                        </span>
                        {i === 0 && (
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-[#FFB238] px-1.5 py-0.5 text-[9.5px] font-bold text-[#14161B]">
                            Best
                          </span>
                        )}
                        {peakRush && isFixed && (
                          <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-0.5 rounded-full bg-[#14161B] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#F6B51E]">
                            <Zap className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                            No surge
                          </span>
                        )}
                      </div>
                      <div className="shrink-0 tabular-nums">
                        <span className="font-bold text-[var(--text-primary)]">
                          ₹{q.fare}
                        </span>
                        <span className="ml-1.5 text-[10.5px] text-[var(--text-secondary)]">
                          {q.eta}m
                        </span>
                      </div>
                    </div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                      <motion.div
                        className="h-full rounded-full"
                        style={{
                          backgroundColor: i === 0 ? '#F6B51E' : q.color,
                        }}
                        initial={false}
                        animate={{ width: `${barWidth}%` }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.35 }}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* CHAPTER 3: 7-City Live Price Radar */}
        {safeIdx === 2 && (
          <motion.div
            key="story-stage-2"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            className="space-y-2"
          >
            <p className="text-[11px] text-[var(--text-secondary)]">
              Click any city to tune hero phone &amp; calculator fares live:
            </p>
            <div className="space-y-1.5">
              {cityComparison.map(({ city, cheapest, highest }) => {
                const isSelected = city.id === selectedCity.id;
                const fillPct = Math.max(
                  24,
                  Math.round((cheapest / maxCityFare) * 100)
                );
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => onSelectCity(city.id)}
                    className={`w-full rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? 'border-[#14161B] bg-[#FDEFC8] text-[#14161B]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] hover:border-[#F6B51E]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-semibold">
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{city.name}</span>
                        <span className="text-[10.5px] opacity-70 tabular-nums">
                          {city.factor.toFixed(2)}×
                        </span>
                      </span>
                      <span className="font-bold tabular-nums">
                        ₹{cheapest} – ₹{highest}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${fillPct}%`,
                          backgroundColor: isSelected ? '#14161B' : '#F6B51E',
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* CHAPTER 4: Savings Finale + Calculator Handoff */}
        {safeIdx === 3 && (
          <motion.div
            key="story-stage-3"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            className="space-y-3.5"
          >
            <div className="rounded-xl border border-[#F6B51E] bg-[#FDEFC8] p-3.5 text-[#14161B] dark:bg-[#FFB238]/15 dark:text-[var(--text-primary)]">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Trip summary · {selectedCity.name}
              </div>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                Save ₹{savingsAmount} ({savingsPct}% less)
              </p>
              <p className="mt-1 text-xs">
                {bestOverall?.name} ({'₹'}
                {bestOverall?.fare}) vs {worstOverall?.name} ({'₹'}
                {worstOverall?.fare}) on {activePickup} → {activeDrop}.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onJumpToCalculator}
                className="rounded-xl bg-[#14161B] py-2.5 text-xs font-semibold text-white hover:bg-[#23262F] transition-colors"
              >
                Compare all 9 fares
              </button>
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[#F6B51E] transition-colors"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                Back to hero map
              </button>
            </div>
          </motion.div>
        )}
    </div>
  );
}
