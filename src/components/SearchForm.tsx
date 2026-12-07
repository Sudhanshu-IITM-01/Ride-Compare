import {
  FormEvent,
  KeyboardEvent,
  ReactNode,
  useMemo,
  useRef,
  useState,
} from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { CITY_PLACES, getPlaceSuggestions } from '../lib/cityPlaces';
import { CITIES, VehicleFilter } from '../lib/providers';
import { TripMetrics } from '../lib/fareEngine';
import { RouteVisual } from './RouteVisual';

interface SearchFormProps {
  pickup: string;
  drop: string;
  cityId: string;
  vehicleFilter: VehicleFilter;
  searchId: number;
  activeRoute: { pickup: string; drop: string; trip: TripMetrics } | null;
  onPickupChange: (value: string) => void;
  onDropChange: (value: string) => void;
  onCityChange: (cityId: string) => void;
  onVehicleChange: (vehicle: VehicleFilter) => void;
  onSubmit: () => void;
}

const VEHICLE_OPTIONS: { value: VehicleFilter; label: string }[] = [
  { value: 'all', label: 'All vehicles' },
  { value: 'bike', label: 'Bike' },
  { value: 'auto', label: 'Auto' },
  { value: 'car', label: 'Car' },
];

interface LocationAutocompleteProps {
  id: string;
  label: string;
  value: string;
  otherValue: string;
  cityId: string;
  cityName: string;
  placeholder: string;
  icon: ReactNode;
  onChange: (value: string) => void;
}

function LocationAutocomplete({
  id,
  label,
  value,
  otherValue,
  cityId,
  cityName,
  placeholder,
  icon,
  onChange,
}: LocationAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const blurTimeoutRef = useRef<number | null>(null);

  const suggestions = useMemo(
    () => getPlaceSuggestions(cityId, value, otherValue, 6),
    [cityId, value, otherValue]
  );

  const showMenu = open && suggestions.length > 0;

  const selectSuggestion = (place: string) => {
    onChange(place);
    setOpen(false);
    setActiveIdx(-1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!showMenu) {
      if (e.key === 'ArrowDown' && suggestions.length > 0) {
        setOpen(true);
        setActiveIdx(0);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      selectSuggestion(suggestions[activeIdx]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActiveIdx(-1);
    }
  };

  return (
    <div className="relative">
      <label
        htmlFor={id}
        className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
      >
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
          {icon}
        </span>
        <input
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showMenu}
          aria-controls={showMenu ? `${id}-listbox` : undefined}
          aria-activedescendant={
            showMenu && activeIdx >= 0 ? `${id}-opt-${activeIdx}` : undefined
          }
          value={value}
          onFocus={() => {
            if (blurTimeoutRef.current) {
              window.clearTimeout(blurTimeoutRef.current);
            }
            setOpen(true);
          }}
          onBlur={() => {
            blurTimeoutRef.current = window.setTimeout(() => {
              setOpen(false);
              setActiveIdx(-1);
            }, 120);
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActiveIdx(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] py-2.5 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none transition-colors"
        />
      </div>

      {showMenu && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-label={`${cityName} place suggestions`}
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-56 overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 shadow-[0_20px_40px_-20px_rgba(20,22,27,0.35)] list-none m-0"
        >
          <li
            role="presentation"
            className="px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]"
          >
            Places in {cityName}
          </li>
          {suggestions.map((place, index) => {
            const isActive = index === activeIdx;
            return (
              <li
                key={place}
                id={`${id}-opt-${index}`}
                role="option"
                aria-selected={isActive}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectSuggestion(place);
                }}
                onMouseEnter={() => setActiveIdx(index)}
                className={`flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-[var(--accent-soft)] text-[#14161B] font-semibold'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]'
                }`}
              >
                <MapPin
                  className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]"
                  aria-hidden="true"
                />
                <span className="truncate">{place}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function SearchForm({
  pickup,
  drop,
  cityId,
  vehicleFilter,
  searchId,
  activeRoute,
  onPickupChange,
  onDropChange,
  onCityChange,
  onVehicleChange,
  onSubmit,
}: SearchFormProps) {
  const [error, setError] = useState<string | null>(null);
  const selectedCity = CITIES.find((c) => c.id === cityId) ?? CITIES[0];
  const cityDefaults = CITY_PLACES[cityId] ?? CITY_PLACES.bengaluru;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pickup.trim() || !drop.trim()) {
      setError('Enter both a pickup location and a drop location to compare fares.');
      return;
    }
    setError(null);
    onSubmit();
  }

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-[36px] bg-[radial-gradient(closest-side,rgba(246,181,30,0.22),transparent)] blur-xl"
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-[var(--card-shadow)]"
      >
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]"
            />
            <span className="font-display text-sm font-bold text-[var(--text-primary)]">
              Trip fare estimator
            </span>
          </div>
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[#14161B]">
            6 apps · 9 rides
          </span>
        </div>

        <div className="space-y-3">
          <LocationAutocomplete
            id="pickup-input"
            label="Pickup location"
            value={pickup}
            otherValue={drop}
            cityId={cityId}
            cityName={selectedCity.name}
            placeholder={cityDefaults.pickupPlaceholder}
            icon={
              <MapPin
                className="h-4 w-4 text-[var(--text-secondary)]"
                aria-hidden="true"
              />
            }
            onChange={(val) => {
              onPickupChange(val);
              if (error) setError(null);
            }}
          />

          <LocationAutocomplete
            id="drop-input"
            label="Drop location"
            value={drop}
            otherValue={pickup}
            cityId={cityId}
            cityName={selectedCity.name}
            placeholder={cityDefaults.dropPlaceholder}
            icon={
              <Navigation
                className="h-4 w-4 text-[var(--accent-text)]"
                aria-hidden="true"
              />
            }
            onChange={(val) => {
              onDropChange(val);
              if (error) setError(null);
            }}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="city-select"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                City
              </label>
              <select
                id="city-select"
                value={cityId}
                onChange={(e) => onCityChange(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none transition-colors"
              >
                {CITIES.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="vehicle-select"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Vehicle type
              </label>
              <select
                id="vehicle-select"
                value={vehicleFilter}
                onChange={(e) => onVehicleChange(e.target.value as VehicleFilter)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none transition-colors"
              >
                {VEHICLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-3.5">
          <RouteVisual
            searchId={searchId}
            pickup={activeRoute?.pickup ?? ''}
            drop={activeRoute?.drop ?? ''}
            trip={activeRoute?.trip ?? null}
          />
        </div>

        {error && (
          <p role="alert" className="mt-3 text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <div className="mt-4">
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[var(--accent-bg)] px-5 font-display text-sm font-bold text-[var(--accent-text-on-bg)] shadow-[0_12px_24px_-12px_rgba(20,22,27,0.45)] hover:opacity-95 active:scale-[0.99] transition-[opacity,transform]"
          >
            Compare fares
          </button>
        </div>
      </form>
    </div>
  );
}
