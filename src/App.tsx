import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CITIES, VehicleFilter } from './lib/providers';
import {
  deriveTrip,
  filterAndSortQuotes,
  localFareEngine,
  RideQuote,
  SortMode,
  TripMetrics,
} from './lib/fareEngine';
import { IntroSplash } from './components/IntroSplash';
import { Header } from './components/Header';
import { InteractiveHero } from './components/InteractiveHero';
import { ScrollJourney } from './components/ScrollJourney';
import { SearchForm } from './components/SearchForm';
import { SavingsBanner } from './components/SavingsBanner';
import { SortFilterBar } from './components/SortFilterBar';
import { ResultsList } from './components/ResultsList';
import { Footer } from './components/Footer';
import { BackToTop } from './components/BackToTop';
import { SectionRail } from './components/SectionRail';
import { QuickDrawerTab } from './components/QuickDrawerTab';
import {
  AccountTab,
  AccountWalletModal,
} from './components/AccountWalletModal';
import {
  CheckoutTarget,
  PaymentCheckoutModal,
} from './components/PaymentCheckoutModal';
import {
  createPaidBooking,
  loadDashboardState,
  PaymentMethod,
  removeSavedTrip,
  RiderDashboardState,
  saveCommuteTrip,
  SavedTripRecord,
  signInRider,
  signOutRider,
  signUpRider,
  topUpWallet,
} from './lib/rideStore';
import { supabase } from './lib/supabaseClient';
import NotFoundPage, { isNotFoundPath } from './components/ui/page-not-found';

interface ActiveSearch {
  id: number;
  pickup: string;
  drop: string;
  cityName: string;
  trip: TripMetrics;
  allQuotes: RideQuote[];
}

export function App() {
  const prefersReducedMotion = useReducedMotion();
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [pathname, setPathname] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  useEffect(() => {
    const syncPath = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', syncPath);
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  const [pickup, setPickup] = useState('');
  const [drop, setDrop] = useState('');
  const [cityId, setCityId] = useState('bengaluru');
  const [vehicleFilter, setVehicleFilter] = useState<VehicleFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('cheapest');
  const [activeSearch, setActiveSearch] = useState<ActiveSearch | null>(null);
  const [dashboard, setDashboard] = useState<RiderDashboardState>({
    profile: null,
    savedTrips: [],
    bookings: [],
    transactions: [],
  });
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<AccountTab>('wallet');
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(
    null
  );

  const calculatorRef = useRef<HTMLElement | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let mounted = true;
    void loadDashboardState().then((next) => {
      if (mounted) setDashboard(next);
    });
    if (!supabase) return () => { mounted = false; };

    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      void loadDashboardState().then((next) => {
        if (mounted) setDashboard(next);
      });
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const selectedCity = useMemo(
    () => CITIES.find((c) => c.id === cityId) ?? CITIES[0],
    [cityId]
  );

  const runSearch = (cleanPickup: string, cleanDrop: string) => {
    const trip = deriveTrip(cleanPickup, cleanDrop);
    const allQuotes = localFareEngine.estimateFares({
      pickup: cleanPickup,
      drop: cleanDrop,
      cityFactor: selectedCity.factor,
      vehicleFilter: 'all',
    });

    setActiveSearch((prev) => ({
      id: (prev?.id ?? 0) + 1,
      pickup: cleanPickup,
      drop: cleanDrop,
      cityName: selectedCity.name,
      trip,
      allQuotes,
    }));

    window.requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    });
  };

  const handleHeroCompare = (
    suggestedPickup?: string,
    suggestedDrop?: string
  ) => {
    if (suggestedPickup && suggestedDrop && !pickup.trim() && !drop.trim()) {
      setPickup(suggestedPickup);
      setDrop(suggestedDrop);
      runSearch(suggestedPickup, suggestedDrop);
      return;
    }

    calculatorRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
    window.setTimeout(() => {
      document.getElementById('pickup-input')?.focus({ preventScroll: true });
    }, 350);
  };

  const handleSearch = () => {
    runSearch(pickup.trim(), drop.trim());
  };

  const displayedQuotes = useMemo(() => {
    if (!activeSearch) return [];
    return filterAndSortQuotes(activeSearch.allQuotes, vehicleFilter, sortMode);
  }, [activeSearch, vehicleFilter, sortMode]);

  const isActiveTripSaved = useMemo(() => {
    if (!activeSearch) return false;
    return dashboard.savedTrips.some(
      (t) =>
        t.cityName === activeSearch.cityName &&
        t.pickup.toLowerCase() === activeSearch.pickup.toLowerCase() &&
        t.dropLocation.toLowerCase() === activeSearch.drop.toLowerCase()
    );
  }, [activeSearch, dashboard.savedTrips]);

  const handleSaveActiveTrip = async () => {
    if (!activeSearch) return;
    if (!dashboard.profile) {
      setAccountTab('saved');
      setAccountOpen(true);
      return;
    }
    const cheapest = filterAndSortQuotes(
      activeSearch.allQuotes,
      'all',
      'cheapest'
    )[0];
    const next = await saveCommuteTrip({
      cityId,
      cityName: activeSearch.cityName,
      pickup: activeSearch.pickup,
      drop: activeSearch.drop,
      distanceKm: activeSearch.trip.distanceKm,
      cheapestProvider: cheapest?.name ?? 'Rapido Bike',
      cheapestFare: cheapest?.fare ?? 65,
    });
    setDashboard(next);
  };

  const handleLoadSavedTrip = (saved: SavedTripRecord) => {
    setCityId(saved.cityId);
    setPickup(saved.pickup);
    setDrop(saved.dropLocation);
    setAccountOpen(false);
    const cityObj = CITIES.find((c) => c.id === saved.cityId) ?? selectedCity;
    const trip = deriveTrip(saved.pickup, saved.dropLocation);
    const allQuotes = localFareEngine.estimateFares({
      pickup: saved.pickup,
      drop: saved.dropLocation,
      cityFactor: cityObj.factor,
      vehicleFilter: 'all',
    });
    setActiveSearch((prev) => ({
      id: (prev?.id ?? 0) + 1,
      pickup: saved.pickup,
      drop: saved.dropLocation,
      cityName: cityObj.name,
      trip,
      allQuotes,
    }));
    window.requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    });
  };

  if (isNotFoundPath(pathname)) {
    return (
      <NotFoundPage
        requestedPath={pathname}
        onGoHome={() => {
          window.history.pushState({}, '', '/');
          setPathname('/');
        }}
      />
    );
  }

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[var(--bg-page)]">
      <IntroSplash />

      <Header
        theme={theme}
        walletBalance={dashboard.profile?.walletBalance ?? null}
        userName={dashboard.profile?.fullName ?? null}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
        onOpenWallet={() => {
          setAccountTab('wallet');
          setAccountOpen(true);
        }}
        onOpenAccount={() => {
          setAccountTab('bookings');
          setAccountOpen(true);
        }}
      />

      <main className="flex-1">
        <InteractiveHero
          pickup={pickup}
          drop={drop}
          cityId={cityId}
          cityCode={selectedCity.code}
          cityFactor={selectedCity.factor}
          cityCoords={selectedCity.coords}
          vehicleFilter={vehicleFilter}
          onCompareClick={handleHeroCompare}
        />

        <ScrollJourney
          cityId={cityId}
          pickup={pickup}
          drop={drop}
          onSelectCity={setCityId}
          onApplyPreset={(presetPickup, presetDrop) => {
            setPickup(presetPickup);
            setDrop(presetDrop);
          }}
          onJumpToCalculator={() => {
            calculatorRef.current?.scrollIntoView({
              behavior: prefersReducedMotion ? 'auto' : 'smooth',
              block: 'start',
            });
          }}
        >
          {/* Interactive Fare Calculator */}
          <section
            ref={calculatorRef}
            id="fare-calculator"
            aria-label="Compare ride fares"
            className="mx-auto max-w-[820px] scroll-mt-28 px-4 pt-10 pb-10 sm:px-6 sm:pt-14 sm:pb-12"
          >
            <div className="mb-5 text-center">
              <div className="inline-block rounded-2xl bg-[var(--bg-page)] px-5 py-2">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  Estimate your trip now
                </h2>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                  Enter your pickup and drop to rank all 9 rides by price or pickup ETA.
                </p>
              </div>
            </div>

            <SearchForm
              pickup={pickup}
              drop={drop}
              cityId={cityId}
              vehicleFilter={vehicleFilter}
              searchId={activeSearch?.id ?? 0}
              activeRoute={
                activeSearch
                  ? {
                      pickup: activeSearch.pickup,
                      drop: activeSearch.drop,
                      trip: activeSearch.trip,
                    }
                  : null
              }
              onPickupChange={setPickup}
              onDropChange={setDrop}
              onCityChange={setCityId}
              onVehicleChange={setVehicleFilter}
              onSubmit={handleSearch}
            />
          </section>

          {/* Results section — hidden until first search */}
          <AnimatePresence>
            {activeSearch && (
              <motion.section
                ref={resultsRef}
                id="results"
                key="results-section"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
                aria-label="Fare comparison results"
                className="mx-auto max-w-[880px] scroll-mt-24 px-4 pb-12 sm:px-6 sm:pb-16"
              >
                <div className="flex flex-col gap-4">
                  <SavingsBanner
                    quotes={displayedQuotes}
                    searchId={activeSearch.id}
                  />

                  <SortFilterBar
                    sortMode={sortMode}
                    onSortChange={setSortMode}
                    resultCount={displayedQuotes.length}
                    trip={activeSearch.trip}
                    cityName={activeSearch.cityName}
                    isTripSaved={isActiveTripSaved}
                    onSaveTrip={() => void handleSaveActiveTrip()}
                  />

                  <ResultsList
                    quotes={displayedQuotes}
                    searchId={activeSearch.id}
                    onPayRide={(quote) =>
                      setCheckoutTarget({
                        kind: 'ride',
                        quote,
                        cityName: activeSearch.cityName,
                        pickup: activeSearch.pickup,
                        drop: activeSearch.drop,
                      })
                    }
                  />
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </ScrollJourney>
      </main>

      <Footer />
      <QuickDrawerTab
        cityId={cityId}
        pickup={pickup}
        drop={drop}
        onSelectCity={setCityId}
        onSwapLocations={() => {
          setPickup(drop);
          setDrop(pickup);
        }}
      />
      <SectionRail />
      <BackToTop />

      <AccountWalletModal
        open={accountOpen}
        activeTab={accountTab}
        dashboard={dashboard}
        onChangeTab={setAccountTab}
        onClose={() => setAccountOpen(false)}
        onStartTopup={(amountInr) => {
          setAccountOpen(false);
          setCheckoutTarget({ kind: 'topup', amountInr });
        }}
        onLoadSavedTrip={handleLoadSavedTrip}
        onDeleteSavedTrip={async (id) => {
          const next = await removeSavedTrip(id);
          setDashboard(next);
        }}
        onSignIn={async (email, password) => {
          const next = await signInRider(email, password);
          setDashboard(next);
        }}
        onSignUp={async (email, password, fullName) => {
          const res = await signUpRider(email, password, fullName);
          setDashboard(res.state);
          return { confirmationRequired: res.confirmationRequired };
        }}
        onSignOut={async () => {
          const next = await signOutRider();
          setDashboard(next);
        }}
      />

      <PaymentCheckoutModal
        target={checkoutTarget}
        walletBalance={dashboard.profile?.walletBalance ?? 0}
        userEmail={dashboard.profile?.email ?? 'demo@ridecompare.in'}
        userName={dashboard.profile?.fullName ?? 'Rider'}
        isSignedIn={Boolean(dashboard.profile)}
        onOpenAuth={() => {
          setAccountTab('wallet');
          setAccountOpen(true);
        }}
        onClose={() => setCheckoutTarget(null)}
        onConfirmRide={async ({
          quote,
          cityName,
          pickup: ridePickup,
          drop: rideDrop,
          paymentMethod,
          paymentRef,
        }) => {
          const res = await createPaidBooking({
            quote,
            cityName,
            pickup: ridePickup,
            drop: rideDrop,
            paymentMethod,
            paymentRef,
          });
          setDashboard(res.state);
          return res.booking;
        }}
        onConfirmTopup={async (
          amountInr: number,
          method: PaymentMethod,
          paymentRef: string
        ) => {
          const next = await topUpWallet(amountInr, method, paymentRef);
          setDashboard(next);
        }}
      />
    </div>
  );
}

export default App;
