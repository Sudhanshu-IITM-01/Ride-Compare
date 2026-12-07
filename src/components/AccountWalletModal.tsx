import { FormEvent, useState } from 'react';
import {
  Bookmark,
  Database,
  LogOut,
  Plus,
  Receipt,
  Trash2,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  RiderDashboardState,
  SavedTripRecord,
} from '../lib/rideStore';
import { isSupabaseConfigured } from '../lib/supabaseClient';

export type AccountTab = 'wallet' | 'bookings' | 'saved';

interface AccountWalletModalProps {
  open: boolean;
  activeTab: AccountTab;
  dashboard: RiderDashboardState;
  onChangeTab: (tab: AccountTab) => void;
  onClose: () => void;
  onStartTopup: (amountInr: number) => void;
  onLoadSavedTrip: (trip: SavedTripRecord) => void;
  onDeleteSavedTrip: (id: string) => Promise<void>;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ confirmationRequired: boolean }>;
  onSignOut: () => Promise<void>;
}

const TOPUP_PRESETS = [100, 250, 500];

export function AccountWalletModal({
  open,
  activeTab,
  dashboard,
  onChangeTab,
  onClose,
  onStartTopup,
  onLoadSavedTrip,
  onDeleteSavedTrip,
  onSignIn,
  onSignUp,
  onSignOut,
}: AccountWalletModalProps) {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('demo@ridecompare.in');
  const [password, setPassword] = useState('ridecompare123');
  const [fullName, setFullName] = useState('Rider');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const profile = dashboard.profile;

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setSubmitting(true);
    try {
      if (authMode === 'signin') {
        await onSignIn(email, password);
      } else {
        const res = await onSignUp(email, password, fullName);
        if (res.confirmationRequired) {
          setAuthMessage(
            'Check your email inbox for the Supabase confirmation link, then sign in.'
          );
        }
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication error.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Account, Wallet and Saved Rides"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 bg-[#14161B] p-5 text-white">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#242834] px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase text-[#F6B51E]">
                <Database className="h-3 w-3" aria-hidden="true" />
                {isSupabaseConfigured
                  ? 'Supabase PostgreSQL Live'
                  : 'Free Local Test DB'}
              </span>
              {profile && (
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  Signed in
                </span>
              )}
            </div>
            <h2 className="font-display mt-2 text-lg font-bold">
              {profile ? profile.fullName : 'Sign in to RideCompare'}
            </h2>
            <p className="text-xs text-[#B8BCC6]">
              {profile
                ? `${profile.email} · Wallet ₹${profile.walletBalance}`
                : 'Sync your wallet balance, saved commutes, and ride receipts'}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {profile && (
              <button
                type="button"
                onClick={() => void onSignOut()}
                aria-label="Sign out"
                title="Sign out"
                className="grid h-8 w-8 place-items-center rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close account modal"
              className="grid h-8 w-8 place-items-center rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {!profile ? (
            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-surface-elevated)] p-1">
                <button
                  type="button"
                  onClick={() => setAuthMode('signin')}
                  className={`rounded-lg py-1.5 text-xs font-semibold ${
                    authMode === 'signin'
                      ? 'bg-[#14161B] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className={`rounded-lg py-1.5 text-xs font-semibold ${
                    authMode === 'signup'
                      ? 'bg-[#14161B] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Create free account
                </button>
              </div>

              {authMode === 'signup' && (
                <div>
                  <label
                    htmlFor="rc-auth-name"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Full name
                  </label>
                  <input
                    id="rc-auth-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="rc-auth-email"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Email
                </label>
                <input
                  id="rc-auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="rc-auth-pass"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Password
                </label>
                <input
                  id="rc-auth-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              {authError && (
                <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                  {authError}
                </p>
              )}
              {authMessage && (
                <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                  {authMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB238] py-2.5 text-xs font-bold text-[#14161B] hover:brightness-105 disabled:opacity-60"
              >
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                {authMode === 'signin'
                  ? isSupabaseConfigured
                    ? 'Sign in with Supabase'
                    : 'Continue with Free Demo Account'
                  : 'Create Free Account (₹250 starter balance)'}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Sub-tabs */}
              <div
                role="tablist"
                aria-label="Account sections"
                className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bg-surface-elevated)] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'wallet'}
                  onClick={() => onChangeTab('wallet')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
                    activeTab === 'wallet'
                      ? 'bg-[#14161B] text-[#F6B51E]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                  Wallet
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'bookings'}
                  onClick={() => onChangeTab('bookings')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
                    activeTab === 'bookings'
                      ? 'bg-[#14161B] text-[#F6B51E]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                  Bookings ({dashboard.bookings.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'saved'}
                  onClick={() => onChangeTab('saved')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
                    activeTab === 'saved'
                      ? 'bg-[#14161B] text-[#F6B51E]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  Saved ({dashboard.savedTrips.length})
                </button>
              </div>

              {/* WALLET TAB */}
              {activeTab === 'wallet' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#F6B51E] bg-[#FDEFC8] p-4 text-[#14161B]">
                    <p className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                      Available Wallet Balance (Test Mode)
                    </p>
                    <p className="font-display mt-1 text-3xl font-extrabold tabular-nums">
                      ₹{profile.walletBalance}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {TOPUP_PRESETS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => onStartTopup(amt)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#14161B] px-3 py-1.5 text-xs font-bold text-[#F6B51E] hover:bg-[#23262F] transition-colors"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />₹{amt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Recent Wallet Ledger
                    </h3>
                    {dashboard.transactions.length === 0 ? (
                      <p className="text-xs text-[var(--text-secondary)]">
                        No transactions yet.
                      </p>
                    ) : (
                      dashboard.transactions.slice(0, 6).map((tx) => (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[var(--text-primary)]">
                              {tx.note || (tx.txType === 'topup' ? 'Top-up' : 'Ride payment')}
                            </p>
                            <p className="text-[10.5px] text-[var(--text-secondary)]">
                              {tx.paymentMethod.toUpperCase()} · {tx.paymentRef}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 font-bold tabular-nums ${
                              tx.txType === 'topup'
                                ? 'text-emerald-600'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {tx.txType === 'topup' ? '+' : '-'}₹{tx.amountInr}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* BOOKINGS TAB */}
              {activeTab === 'bookings' && (
                <div className="space-y-2.5">
                  {dashboard.bookings.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 text-center text-xs text-[var(--text-secondary)]">
                      No paid test bookings yet. Compare a trip and click{' '}
                      <strong className="text-[var(--text-primary)]">Pay ₹...</strong> on any ride row to test checkout!
                    </div>
                  ) : (
                    dashboard.bookings.map((bk) => (
                      <div
                        key={bk.id}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-[var(--text-primary)]">
                            {bk.providerName} · ₹{bk.fareInr}
                          </span>
                          <span className="rounded-full bg-[#FDEFC8] px-2 py-0.5 text-[10px] font-bold text-[#14161B] tabular-nums">
                            OTP {bk.pickupOtp}
                          </span>
                        </div>
                        <p className="text-[var(--text-secondary)]">
                          {bk.cityName}: {bk.pickup} → {bk.dropLocation}
                        </p>
                        <div className="flex items-center justify-between text-[10.5px] text-[var(--text-secondary)] pt-1 border-t border-[var(--border-subtle)]">
                          <span>Ref: {bk.bookingRef}</span>
                          <span className="font-semibold text-emerald-600 uppercase">
                            Paid ({bk.paymentMethod})
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* SAVED TRIPS TAB */}
              {activeTab === 'saved' && (
                <div className="space-y-2.5">
                  {dashboard.savedTrips.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 text-center text-xs text-[var(--text-secondary)]">
                      No saved trips yet. Search any route and click{' '}
                      <strong className="text-[var(--text-primary)]">Save trip</strong>!
                    </div>
                  ) : (
                    dashboard.savedTrips.map((trip) => (
                      <div
                        key={trip.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold text-[var(--text-primary)]">
                            {trip.pickup} → {trip.dropLocation}
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                            {trip.cityName} · {trip.distanceKm.toFixed(1)} km · From ₹{trip.cheapestFare} ({trip.cheapestProvider})
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLoadSavedTrip(trip)}
                            className="rounded-lg bg-[#14161B] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#23262F]"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            aria-label="Delete saved trip"
                            onClick={() => void onDeleteSavedTrip(trip.id)}
                            className="grid h-7 w-7 place-items-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {!isSupabaseConfigured && (
            <p className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              Running in <strong className="text-[var(--text-primary)]">Free Local Test DB</strong> mode (₹0). To connect cloud PostgreSQL + Auth on Supabase Free Tier, run{' '}
              <code>supabase/schema.sql</code> and add{' '}
              <code>VITE_SUPABASE_URL</code> + <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env</code>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
