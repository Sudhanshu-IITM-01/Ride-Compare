import { RideQuote } from './fareEngine';
import {
  isSupabaseConfigured,
  razorpayTestKeyId,
  supabase,
} from './supabaseClient';

export type PaymentMethod = 'upi' | 'card' | 'wallet' | 'razorpay_test';

export interface RiderProfile {
  id: string;
  email: string;
  fullName: string;
  walletBalance: number;
  isDemoLocal: boolean;
}

export interface SavedTripRecord {
  id: string;
  cityId: string;
  cityName: string;
  pickup: string;
  dropLocation: string;
  distanceKm: number;
  cheapestProvider: string;
  cheapestFare: number;
  createdAt: string;
}

export interface RideBookingRecord {
  id: string;
  bookingRef: string;
  providerName: string;
  providerBrand: string;
  vehicleType: string;
  cityName: string;
  pickup: string;
  dropLocation: string;
  distanceKm: number;
  durationMin: number;
  fareInr: number;
  paymentMethod: PaymentMethod;
  paymentRef: string;
  paymentStatus: 'paid' | 'pending';
  pickupOtp: string;
  createdAt: string;
}

export interface WalletTransactionRecord {
  id: string;
  txType: 'topup' | 'ride_debit';
  amountInr: number;
  paymentMethod: PaymentMethod;
  paymentRef: string;
  note: string;
  createdAt: string;
}

export interface RiderDashboardState {
  profile: RiderProfile | null;
  savedTrips: SavedTripRecord[];
  bookings: RideBookingRecord[];
  transactions: WalletTransactionRecord[];
}

const LOCAL_STORAGE_KEY = 'ridecompare_local_db_v1';

interface LocalDbSchema {
  signedIn: boolean;
  profile: RiderProfile;
  savedTrips: SavedTripRecord[];
  bookings: RideBookingRecord[];
  transactions: WalletTransactionRecord[];
}

function defaultLocalDb(): LocalDbSchema {
  const now = new Date().toISOString();
  return {
    signedIn: true,
    profile: {
      id: 'local-demo-rider',
      email: 'demo@ridecompare.in',
      fullName: 'Demo Rider',
      walletBalance: 500,
      isDemoLocal: true,
    },
    savedTrips: [
      {
        id: 'local-trip-1',
        cityId: 'hyderabad',
        cityName: 'Hyderabad',
        pickup: 'HITEC City Metro',
        dropLocation: 'Banjara Hills Road No 12',
        distanceKm: 9.2,
        cheapestProvider: 'Rapido Bike',
        cheapestFare: 65,
        createdAt: now,
      },
    ],
    bookings: [],
    transactions: [
      {
        id: 'local-tx-welcome',
        txType: 'topup',
        amountInr: 500,
        paymentMethod: 'upi',
        paymentRef: 'pay_welcome_demo_500',
        note: 'Starter free test wallet credit',
        createdAt: now,
      },
    ],
  };
}

function readLocalDb(): LocalDbSchema {
  if (typeof window === 'undefined') return defaultLocalDb();
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const initial = defaultLocalDb();
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
    const fallback = defaultLocalDb();
    return {
      signedIn: parsed.signedIn ?? true,
      profile: parsed.profile ?? fallback.profile,
      savedTrips: Array.isArray(parsed.savedTrips) ? parsed.savedTrips : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    };
  } catch {
    return defaultLocalDb();
  }
}

function writeLocalDb(data: LocalDbSchema) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function validateUpiId(upiId: string): boolean {
  return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(upiId.trim());
}

export function validateTopUpAmount(amount: number): boolean {
  return Number.isInteger(amount) && amount >= 10 && amount <= 10000;
}

export function generateBookingRef(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `RC-${new Date().getFullYear()}-${num}`;
}

export function generatePickupOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function generateTestPaymentRef(method: PaymentMethod): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `pay_${method}_${rand}`;
}

export async function loadDashboardState(): Promise<RiderDashboardState> {
  if (!isSupabaseConfigured || !supabase) {
    const db = readLocalDb();
    if (!db.signedIn) {
      return { profile: null, savedTrips: [], bookings: [], transactions: [] };
    }
    return {
      profile: db.profile,
      savedTrips: db.savedTrips,
      bookings: db.bookings,
      transactions: db.transactions,
    };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    return { profile: null, savedTrips: [], bookings: [], transactions: [] };
  }

  const userId = session.user.id;
  const [profileRes, tripsRes, bookingsRes, txRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase
      .from('saved_trips')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('ride_bookings')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(25),
    supabase
      .from('wallet_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(25),
  ]);

  const row = profileRes.data;
  const profile: RiderProfile = {
    id: userId,
    email: row?.email ?? session.user.email ?? 'rider@ridecompare.in',
    fullName: row?.full_name ?? 'Rider',
    walletBalance: Number(row?.wallet_balance ?? 250),
    isDemoLocal: false,
  };

  return {
    profile,
    savedTrips: (tripsRes.data ?? []).map((t) => ({
      id: String(t.id),
      cityId: String(t.city_id),
      cityName: String(t.city_name),
      pickup: String(t.pickup),
      dropLocation: String(t.drop_location),
      distanceKm: Number(t.distance_km),
      cheapestProvider: String(t.cheapest_provider),
      cheapestFare: Number(t.cheapest_fare),
      createdAt: String(t.created_at),
    })),
    bookings: (bookingsRes.data ?? []).map((b) => ({
      id: String(b.id),
      bookingRef: String(b.booking_ref),
      providerName: String(b.provider_name),
      providerBrand: String(b.provider_brand),
      vehicleType: String(b.vehicle_type),
      cityName: String(b.city_name),
      pickup: String(b.pickup),
      dropLocation: String(b.drop_location),
      distanceKm: Number(b.distance_km),
      durationMin: Number(b.duration_min),
      fareInr: Number(b.fare_inr),
      paymentMethod: b.payment_method as PaymentMethod,
      paymentRef: String(b.payment_ref),
      paymentStatus: b.payment_status === 'pending' ? 'pending' : 'paid',
      pickupOtp: String(b.pickup_otp),
      createdAt: String(b.created_at),
    })),
    transactions: (txRes.data ?? []).map((tx) => ({
      id: String(tx.id),
      txType: tx.tx_type === 'ride_debit' ? 'ride_debit' : 'topup',
      amountInr: Number(tx.amount_inr),
      paymentMethod: tx.payment_method as PaymentMethod,
      paymentRef: String(tx.payment_ref),
      note: String(tx.note ?? ''),
      createdAt: String(tx.created_at),
    })),
  };
}

export async function signInRider(
  email: string,
  password: string
): Promise<RiderDashboardState> {
  if (!isSupabaseConfigured || !supabase) {
    const db = readLocalDb();
    db.signedIn = true;
    db.profile = {
      ...db.profile,
      email: email.trim() || 'demo@ridecompare.in',
      fullName: (email.split('@')[0] || 'Rider').slice(0, 24),
    };
    writeLocalDb(db);
    return loadDashboardState();
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw new Error(error.message);
  return loadDashboardState();
}

export async function signUpRider(
  email: string,
  password: string,
  fullName: string
): Promise<{ state: RiderDashboardState; confirmationRequired: boolean }> {
  if (!isSupabaseConfigured || !supabase) {
    const db = readLocalDb();
    db.signedIn = true;
    db.profile = {
      ...db.profile,
      email: email.trim() || 'demo@ridecompare.in',
      fullName: fullName.trim() || 'Rider',
    };
    writeLocalDb(db);
    return { state: await loadDashboardState(), confirmationRequired: false };
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { full_name: fullName.trim() || 'Rider' } },
  });
  if (error) throw new Error(error.message);
  return {
    state: await loadDashboardState(),
    confirmationRequired: !data.session,
  };
}

export async function signOutRider(): Promise<RiderDashboardState> {
  if (!isSupabaseConfigured || !supabase) {
    const db = readLocalDb();
    db.signedIn = false;
    writeLocalDb(db);
    return { profile: null, savedTrips: [], bookings: [], transactions: [] };
  }
  await supabase.auth.signOut();
  return { profile: null, savedTrips: [], bookings: [], transactions: [] };
}

export async function topUpWallet(
  amountInr: number,
  method: PaymentMethod,
  paymentRef: string
): Promise<RiderDashboardState> {
  if (!validateTopUpAmount(amountInr)) {
    throw new Error('Top-up amount must be a whole rupee amount between ₹10 and ₹10,000.');
  }

  if (!isSupabaseConfigured || !supabase) {
    const db = readLocalDb();
    if (!db.signedIn) throw new Error('Sign in first to add wallet funds.');
    db.profile.walletBalance += amountInr;
    db.transactions.unshift({
      id: `tx-${Date.now()}`,
      txType: 'topup',
      amountInr,
      paymentMethod: method,
      paymentRef,
      note: 'Wallet top-up',
      createdAt: new Date().toISOString(),
    });
    writeLocalDb(db);
    return loadDashboardState();
  }

  const { error } = await supabase.rpc('topup_wallet', {
    p_amount: amountInr,
    p_method: method,
    p_payment_ref: paymentRef,
  });
  if (error) throw new Error(error.message);
  return loadDashboardState();
}

export async function createPaidBooking(params: {
  quote: RideQuote;
  cityName: string;
  pickup: string;
  drop: string;
  paymentMethod: PaymentMethod;
  paymentRef: string;
}): Promise<{ state: RiderDashboardState; booking: RideBookingRecord }> {
  const { quote, cityName, pickup, drop, paymentMethod, paymentRef } = params;
  const bookingRef = generateBookingRef();
  const pickupOtp = generatePickupOtp();

  if (!isSupabaseConfigured || !supabase) {
    const db = readLocalDb();
    if (!db.signedIn) throw new Error('Sign in first to complete checkout.');
    if (paymentMethod === 'wallet') {
      if (db.profile.walletBalance < quote.fare) {
        throw new Error('Insufficient wallet balance for this ride.');
      }
      db.profile.walletBalance -= quote.fare;
      db.transactions.unshift({
        id: `tx-${Date.now()}`,
        txType: 'ride_debit',
        amountInr: quote.fare,
        paymentMethod: 'wallet',
        paymentRef,
        note: `${quote.name} · ${pickup} to ${drop}`,
        createdAt: new Date().toISOString(),
      });
    }

    const booking: RideBookingRecord = {
      id: `bk-${Date.now()}`,
      bookingRef,
      providerName: quote.name,
      providerBrand: quote.brand,
      vehicleType: quote.vehicle,
      cityName,
      pickup,
      dropLocation: drop,
      distanceKm: quote.distanceKm,
      durationMin: quote.durationMin,
      fareInr: quote.fare,
      paymentMethod,
      paymentRef,
      paymentStatus: 'paid',
      pickupOtp,
      createdAt: new Date().toISOString(),
    };
    db.bookings.unshift(booking);
    writeLocalDb(db);
    return { state: await loadDashboardState(), booking };
  }

  const { error } = await supabase.rpc('create_ride_booking', {
    p_booking_ref: bookingRef,
    p_provider_name: quote.name,
    p_provider_brand: quote.brand,
    p_vehicle_type: quote.vehicle,
    p_city_name: cityName,
    p_pickup: pickup,
    p_drop: drop,
    p_distance_km: quote.distanceKm,
    p_duration_min: quote.durationMin,
    p_fare_inr: quote.fare,
    p_payment_method: paymentMethod,
    p_payment_ref: paymentRef,
    p_pickup_otp: pickupOtp,
  });

  if (error) throw new Error(error.message);
  const state = await loadDashboardState();
  const created =
    state.bookings.find((b) => b.bookingRef === bookingRef) ?? state.bookings[0];
  return { state, booking: created };
}

export async function saveCommuteTrip(params: {
  cityId: string;
  cityName: string;
  pickup: string;
  drop: string;
  distanceKm: number;
  cheapestProvider: string;
  cheapestFare: number;
}): Promise<RiderDashboardState> {
  if (!isSupabaseConfigured || !supabase) {
    const db = readLocalDb();
    if (!db.signedIn) throw new Error('Sign in first to save trips.');
    const duplicate = db.savedTrips.some(
      (t) =>
        t.cityId === params.cityId &&
        t.pickup.toLowerCase() === params.pickup.toLowerCase() &&
        t.dropLocation.toLowerCase() === params.drop.toLowerCase()
    );
    if (!duplicate) {
      db.savedTrips.unshift({
        id: `trip-${Date.now()}`,
        cityId: params.cityId,
        cityName: params.cityName,
        pickup: params.pickup,
        dropLocation: params.drop,
        distanceKm: params.distanceKm,
        cheapestProvider: params.cheapestProvider,
        cheapestFare: params.cheapestFare,
        createdAt: new Date().toISOString(),
      });
      writeLocalDb(db);
    }
    return loadDashboardState();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Sign in with your Supabase account to save trips.');

  const { error } = await supabase.from('saved_trips').insert({
    user_id: user.id,
    city_id: params.cityId,
    city_name: params.cityName,
    pickup: params.pickup,
    drop_location: params.drop,
    distance_km: params.distanceKm,
    cheapest_provider: params.cheapestProvider,
    cheapest_fare: params.cheapestFare,
  });
  if (error) throw new Error(error.message);
  return loadDashboardState();
}

export async function removeSavedTrip(id: string): Promise<RiderDashboardState> {
  if (!isSupabaseConfigured || !supabase) {
    const db = readLocalDb();
    db.savedTrips = db.savedTrips.filter((t) => t.id !== id);
    writeLocalDb(db);
    return loadDashboardState();
  }

  const { error } = await supabase.from('saved_trips').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return loadDashboardState();
}

interface RazorpayPopupWindow extends Window {
  Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
}

/**
 * Opens official Razorpay Checkout.js in free Test Mode if VITE_RAZORPAY_KEY_ID is configured.
 * Falls back cleanly to error if user cancels or script fails to load.
 */
export async function launchRazorpayTestPopup(options: {
  amountInr: number;
  description: string;
  email: string;
  name: string;
}): Promise<string> {
  if (!razorpayTestKeyId) {
    throw new Error('VITE_RAZORPAY_KEY_ID is not set.');
  }

  const win = window as RazorpayPopupWindow;
  if (!win.Razorpay) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Could not load Razorpay script.'));
      document.body.appendChild(script);
    });
  }

  if (!win.Razorpay) {
    throw new Error('Razorpay Checkout unavailable.');
  }

  return new Promise<string>((resolve, reject) => {
    const instance = new win.Razorpay!({
      key: razorpayTestKeyId,
      amount: options.amountInr * 100,
      currency: 'INR',
      name: 'RideCompare (Test Mode)',
      description: options.description,
      prefill: {
        name: options.name,
        email: options.email,
      },
      theme: { color: '#F6B51E' },
      handler: (response: { razorpay_payment_id?: string }) => {
        resolve(
          response.razorpay_payment_id || generateTestPaymentRef('razorpay_test')
        );
      },
      modal: {
        ondismiss: () => reject(new Error('Payment cancelled.')),
      },
    });
    instance.open();
  });
}
