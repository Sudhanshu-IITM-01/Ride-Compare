import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  LoaderCircle,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { RideQuote } from '../lib/fareEngine';
import {
  generateTestPaymentRef,
  launchRazorpayTestPopup,
  PaymentMethod,
  RideBookingRecord,
  validateUpiId,
} from '../lib/rideStore';
import { hasRazorpayTestKey } from '../lib/supabaseClient';

export type CheckoutTarget =
  | {
      kind: 'ride';
      quote: RideQuote;
      cityName: string;
      pickup: string;
      drop: string;
    }
  | {
      kind: 'topup';
      amountInr: number;
    };

interface PaymentCheckoutModalProps {
  target: CheckoutTarget | null;
  walletBalance: number;
  userEmail: string;
  userName: string;
  isSignedIn: boolean;
  onOpenAuth: () => void;
  onClose: () => void;
  onConfirmRide: (params: {
    quote: RideQuote;
    cityName: string;
    pickup: string;
    drop: string;
    paymentMethod: PaymentMethod;
    paymentRef: string;
  }) => Promise<RideBookingRecord>;
  onConfirmTopup: (
    amountInr: number,
    method: PaymentMethod,
    paymentRef: string
  ) => Promise<void>;
}

const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm', 'BHIM'];

export function PaymentCheckoutModal({
  target,
  walletBalance,
  userEmail,
  userName,
  isSignedIn,
  onOpenAuth,
  onClose,
  onConfirmRide,
  onConfirmTopup,
}: PaymentCheckoutModalProps) {
  const [method, setMethod] = useState<'upi' | 'card' | 'wallet'>('upi');
  const [upiId, setUpiId] = useState('success@razorpay');
  const [selectedUpiApp, setSelectedUpiApp] = useState('Google Pay');
  const [cardLast4, setCardLast4] = useState('4111 1111 1111 1111');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedBooking, setCompletedBooking] =
    useState<RideBookingRecord | null>(null);
  const [completedTopupRef, setCompletedTopupRef] = useState<string | null>(
    null
  );

  useEffect(() => {
    setError(null);
    setProcessing(false);
    setCompletedBooking(null);
    setCompletedTopupRef(null);
    if (target?.kind === 'topup') {
      setMethod('upi');
    }
  }, [target]);

  if (!target) return null;

  const amountInr =
    target.kind === 'ride' ? target.quote.fare : target.amountInr;
  const walletSufficient = walletBalance >= amountInr;
  const isDone = Boolean(completedBooking || completedTopupRef);

  const handleSimulatedPay = async () => {
    if (!isSignedIn) {
      onClose();
      onOpenAuth();
      return;
    }

    setError(null);

    if (method === 'upi' && !validateUpiId(upiId)) {
      setError('Enter a valid UPI ID (for example: success@razorpay).');
      return;
    }
    if (method === 'card' && cardLast4.replace(/\s+/g, '').length < 12) {
      setError('Enter a test card number (at least 12 digits).');
      return;
    }
    if (method === 'wallet' && !walletSufficient) {
      setError('Wallet balance is too low. Pick UPI/Card or add wallet funds.');
      return;
    }

    setProcessing(true);
    try {
      await new Promise((r) => window.setTimeout(r, 420));
      const paymentRef = generateTestPaymentRef(method);

      if (target.kind === 'ride') {
        const booking = await onConfirmRide({
          quote: target.quote,
          cityName: target.cityName,
          pickup: target.pickup,
          drop: target.drop,
          paymentMethod: method,
          paymentRef,
        });
        setCompletedBooking(booking);
      } else {
        await onConfirmTopup(target.amountInr, method, paymentRef);
        setCompletedTopupRef(paymentRef);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleRealRazorpayTest = async () => {
    if (!isSignedIn) {
      onClose();
      onOpenAuth();
      return;
    }
    setError(null);
    setProcessing(true);
    try {
      const description =
        target.kind === 'ride'
          ? `${target.quote.name} · ${target.pickup} → ${target.drop}`
          : 'RideCompare Test Wallet Top-up';
      const paymentId = await launchRazorpayTestPopup({
        amountInr,
        description,
        email: userEmail || 'demo@ridecompare.in',
        name: userName || 'Rider',
      });

      if (target.kind === 'ride') {
        const booking = await onConfirmRide({
          quote: target.quote,
          cityName: target.cityName,
          pickup: target.pickup,
          drop: target.drop,
          paymentMethod: 'razorpay_test',
          paymentRef: paymentId,
        });
        setCompletedBooking(booking);
      } else {
        await onConfirmTopup(target.amountInr, 'razorpay_test', paymentId);
        setCompletedTopupRef(paymentId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout cancelled.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="RideCompare Test Checkout"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Razorpay-style Dark Ink Header */}
        <div className="flex items-start justify-between gap-3 bg-[#14161B] p-5 text-white">
          <div>
            <div className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-[#F6B51E] text-xs font-extrabold text-[#14161B]">
                R
              </span>
              <span className="font-display text-sm font-bold">
                RideCompare Pay
              </span>
              <span className="rounded-full bg-[#242834] px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase text-[#F6B51E]">
                FREE TEST MODE
              </span>
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold tabular-nums">
              ₹{amountInr}
            </p>
            <p className="mt-0.5 text-xs text-[#B8BCC6]">
              {target.kind === 'ride'
                ? `${target.quote.name} · ${target.pickup} → ${target.drop}`
                : 'Add free demo credit to your RideCompare Wallet'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="grid h-8 w-8 place-items-center rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5">
          {isDone ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-500/15 text-emerald-600">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                  {completedBooking
                    ? 'Ride confirmed & saved!'
                    : 'Wallet credited!'}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {completedBooking
                    ? `Receipt saved to your database history for ${completedBooking.providerName}.`
                    : `₹${amountInr} added in Test Mode (₹0 real charge).`}
                </p>
              </div>

              {completedBooking && (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 text-left text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">Booking Ref</span>
                    <strong className="font-bold text-[var(--text-primary)] tabular-nums">
                      {completedBooking.bookingRef}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">Pickup OTP</span>
                    <strong className="rounded bg-[#FDEFC8] px-2 py-0.5 font-extrabold text-[#14161B] tabular-nums">
                      {completedBooking.pickupOtp}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">Payment Ref</span>
                    <span className="font-mono text-[11px] text-[var(--text-primary)]">
                      {completedBooking.paymentRef}
                    </span>
                  </div>
                </div>
              )}

              {completedTopupRef && (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 text-xs">
                  <span className="text-[var(--text-secondary)]">Payment Ref: </span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {completedTopupRef}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl bg-[#14161B] py-2.5 text-xs font-bold text-white hover:bg-[#23262F] transition-colors"
              >
                Done
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Payment Method Switcher */}
              <div
                role="tablist"
                aria-label="Payment method"
                className="grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-surface-elevated)] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={method === 'upi'}
                  onClick={() => setMethod('upi')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    method === 'upi'
                      ? 'bg-[#14161B] text-[#F6B51E]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  UPI
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={method === 'card'}
                  onClick={() => setMethod('card')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    method === 'card'
                      ? 'bg-[#14161B] text-[#F6B51E]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                  Card
                </button>
                <button
                  type="button"
                  role="tab"
                  disabled={target.kind === 'topup'}
                  aria-selected={method === 'wallet'}
                  onClick={() => setMethod('wallet')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors disabled:opacity-35 ${
                    method === 'wallet'
                      ? 'bg-[#14161B] text-[#F6B51E]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                  Wallet
                </button>
              </div>

              {method === 'upi' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {UPI_APPS.map((app) => (
                      <button
                        key={app}
                        type="button"
                        onClick={() => setSelectedUpiApp(app)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          selectedUpiApp === app
                            ? 'border-[#14161B] bg-[#FDEFC8] text-[#14161B]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]'
                        }`}
                      >
                        {app}
                      </button>
                    ))}
                  </div>
                  <div>
                    <label
                      htmlFor="rc-upi-input"
                      className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Test UPI ID ({selectedUpiApp})
                    </label>
                    <input
                      id="rc-upi-input"
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="success@razorpay"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#F6B51E] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {method === 'card' && (
                <div className="space-y-2.5">
                  <div>
                    <label
                      htmlFor="rc-card-input"
                      className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Test Card Number (Visa / RuPay Demo)
                    </label>
                    <input
                      id="rc-card-input"
                      type="text"
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value)}
                      maxLength={24}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm tabular-nums text-[var(--text-primary)] focus:border-[#F6B51E] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-[var(--text-secondary)]">
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 tabular-nums">
                      Expiry: 12/28
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 tabular-nums">
                      CVV: •••
                    </div>
                  </div>
                </div>
              )}

              {method === 'wallet' && (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-secondary)]">
                      Available Wallet Balance
                    </span>
                    <strong className="font-display text-base font-extrabold text-[var(--text-primary)] tabular-nums">
                      ₹{walletBalance}
                    </strong>
                  </div>
                  {!walletSufficient && (
                    <p className="text-red-500 font-medium">
                      Short by ₹{amountInr - walletBalance}. Use UPI/Card above or top up first.
                    </p>
                  )}
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400"
                >
                  {error}
                </p>
              )}

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleSimulatedPay}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB238] py-3 text-xs font-bold text-[#14161B] hover:brightness-105 disabled:opacity-60 transition-[filter]"
                >
                  {processing && (
                    <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  {isSignedIn
                    ? `Pay ₹${amountInr} cleanly (Free Test Mode)`
                    : 'Sign in cleanly to pay ₹' + amountInr}
                </button>

                {hasRazorpayTestKey && (
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleRealRazorpayTest}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[#F6B51E] transition-colors"
                  >
                    Launch Razorpay Test Popup
                  </button>
                )}

                <p className="flex items-center justify-center gap-1.5 text-[10.5px] text-[var(--text-secondary)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#F6B51E]" aria-hidden="true" />
                  100% Free Sandbox Checkout · Zero real money deducted
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
