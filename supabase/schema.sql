-- RideCompare Free-Tier Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Paste and run in Supabase Dashboard -> SQL Editor -> New Query

-- 1. User Profiles & In-App Wallet Balance (starts with Rs 250 free demo credit)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default 'Rider',
  wallet_balance integer not null default 250 check (wallet_balance >= 0),
  created_at timestamptz not null default now()
);

-- 2. Saved Commute Routes
create table if not exists public.saved_trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  city_id text not null,
  city_name text not null,
  pickup text not null,
  drop_location text not null,
  distance_km numeric(5, 1) not null check (distance_km > 0),
  cheapest_provider text not null,
  cheapest_fare integer not null check (cheapest_fare > 0),
  created_at timestamptz not null default now()
);

-- 3. Ride Bookings & Simulated/Test Payment Receipts
create table if not exists public.ride_bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  booking_ref text not null unique,
  provider_name text not null,
  provider_brand text not null,
  vehicle_type text not null,
  city_name text not null,
  pickup text not null,
  drop_location text not null,
  distance_km numeric(5, 1) not null check (distance_km > 0),
  duration_min integer not null check (duration_min > 0),
  fare_inr integer not null check (fare_inr > 0),
  payment_method text not null check (payment_method in ('upi', 'card', 'wallet', 'razorpay_test')),
  payment_ref text not null,
  payment_status text not null default 'paid' check (payment_status in ('paid', 'pending')),
  pickup_otp text not null,
  created_at timestamptz not null default now()
);

-- 4. Wallet Ledger Transactions (Top-ups & Ride Debits)
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tx_type text not null check (tx_type in ('topup', 'ride_debit')),
  amount_inr integer not null check (amount_inr > 0),
  payment_method text not null check (payment_method in ('upi', 'card', 'wallet', 'razorpay_test')),
  payment_ref text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- Enable Row Level Security across all tables
alter table public.profiles enable row level security;
alter table public.saved_trips enable row level security;
alter table public.ride_bookings enable row level security;
alter table public.wallet_transactions enable row level security;

-- RLS Policies: Strict per-user ownership via auth.uid()
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Users can update own profile name"
  on public.profiles for update using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users manage own saved trips"
  on public.saved_trips for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users view and create own bookings"
  on public.ride_bookings for select using (auth.uid() = user_id);

create policy "Users insert own bookings"
  on public.ride_bookings for insert with check (auth.uid() = user_id);

create policy "Users view own wallet transactions"
  on public.wallet_transactions for select using (auth.uid() = user_id);

create policy "Users insert own wallet transactions"
  on public.wallet_transactions for insert with check (auth.uid() = user_id);

-- Auto-create profile with Rs 250 demo wallet on new Auth sign-up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, wallet_balance)
  values (
    new.id,
    coalesce(new.email, 'rider@ridecompare.in'),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'Rider'), '@', 1)),
    250
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Atomic Server RPC: Safe Wallet Top-up
create or replace function public.topup_wallet(
  p_amount integer,
  p_method text,
  p_payment_ref text
)
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_balance integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_amount < 10 or p_amount > 10000 then
    raise exception 'Top-up must be between 10 and 10000 INR';
  end if;

  update public.profiles
  set wallet_balance = wallet_balance + p_amount
  where id = v_uid
  returning wallet_balance into v_balance;

  insert into public.wallet_transactions (user_id, tx_type, amount_inr, payment_method, payment_ref, note)
  values (v_uid, 'topup', p_amount, p_method, p_payment_ref, 'Wallet top-up');

  return v_balance;
end;
$$;

-- Atomic Server RPC: Ride Booking + Optional Atomic Wallet Deduction
create or replace function public.create_ride_booking(
  p_booking_ref text,
  p_provider_name text,
  p_provider_brand text,
  p_vehicle_type text,
  p_city_name text,
  p_pickup text,
  p_drop text,
  p_distance_km numeric,
  p_duration_min integer,
  p_fare_inr integer,
  p_payment_method text,
  p_payment_ref text,
  p_pickup_otp text
)
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_balance integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_payment_method = 'wallet' then
    update public.profiles
    set wallet_balance = wallet_balance - p_fare_inr
    where id = v_uid and wallet_balance >= p_fare_inr
    returning wallet_balance into v_balance;

    if not found then
      raise exception 'Insufficient wallet balance';
    end if;

    insert into public.wallet_transactions (user_id, tx_type, amount_inr, payment_method, payment_ref, note)
    values (v_uid, 'ride_debit', p_fare_inr, 'wallet', p_payment_ref, p_provider_name || ' · ' || p_pickup || ' to ' || p_drop);
  else
    select wallet_balance into v_balance from public.profiles where id = v_uid;
  end if;

  insert into public.ride_bookings (
    user_id, booking_ref, provider_name, provider_brand, vehicle_type,
    city_name, pickup, drop_location, distance_km, duration_min, fare_inr,
    payment_method, payment_ref, payment_status, pickup_otp
  ) values (
    v_uid, p_booking_ref, p_provider_name, p_provider_brand, p_vehicle_type,
    p_city_name, p_pickup, p_drop, p_distance_km, p_duration_min, p_fare_inr,
    p_payment_method, p_payment_ref, 'paid', p_pickup_otp
  );

  return coalesce(v_balance, 0);
end;
$$;
