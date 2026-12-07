import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeftRight, Calculator, SlidersHorizontal, X } from 'lucide-react';
import { CITIES } from '../lib/providers';

interface QuickDrawerTabProps {
  cityId: string;
  pickup: string;
  drop: string;
  onSelectCity: (cityId: string) => void;
  onSwapLocations: () => void;
}

export function QuickDrawerTab({
  cityId,
  pickup,
  drop,
  onSelectCity,
  onSwapLocations,
}: QuickDrawerTabProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [open, setOpen] = useState(false);

  const selectedCity = CITIES.find((c) => c.id === cityId) ?? CITIES[0];

  return (
    <>
      {/* Slim Left-Edge Vertical Tab (desktop md+) */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Toggle quick trip drawer"
        style={{ writingMode: 'vertical-rl' }}
        className="hidden md:flex fixed left-0 top-1/2 -translate-y-1/2 z-30 rotate-180 items-center gap-1.5 rounded-l-xl border border-r-0 border-[#2A2D36] bg-[#14161B] px-1.5 py-3 text-[10px] font-bold tracking-[0.2em] uppercase text-[#F8F5EE] shadow-md hover:text-[#F6B51E] transition-colors"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#F6B51E]" aria-hidden="true" />
        <span>Trip Guide</span>
      </button>

      {/* Slide-out Quick Drawer */}
      <AnimatePresence>
        {open && (
          <motion.aside
            aria-label="Quick trip controls"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -24 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            className="fixed left-10 top-1/2 -translate-y-1/2 z-40 w-72 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[0_24px_54px_-16px_rgba(20,22,27,0.45)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-[var(--text-primary)]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#F6B51E]" aria-hidden="true" />
                Quick Trip Controls
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close trip guide"
                className="grid h-6 w-6 place-items-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 space-y-3">
              <div>
                <p className="mb-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                  Active city ({selectedCity.factor.toFixed(2)}×)
                </p>
                <div className="flex flex-wrap gap-1">
                  {CITIES.map((c) => {
                    const active = c.id === cityId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelectCity(c.id)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'bg-[#14161B] text-[#F6B51E]'
                            : 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] hover:bg-[#FDEFC8] hover:text-[#14161B]'
                        }`}
                      >
                        {c.code}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-2.5 text-[11px]">
                <p className="truncate font-semibold text-[var(--text-primary)]">
                  From: {pickup.trim() || 'Default city pickup'}
                </p>
                <p className="mt-1 truncate font-semibold text-[var(--text-primary)]">
                  To: {drop.trim() || 'Default city drop'}
                </p>
                <button
                  type="button"
                  disabled={!pickup.trim() && !drop.trim()}
                  onClick={onSwapLocations}
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 text-[11px] font-semibold text-[var(--text-primary)] disabled:opacity-40 hover:border-[#F6B51E] transition-colors"
                >
                  <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                  Swap pickup &amp; drop
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  document.getElementById('fare-calculator')?.scrollIntoView({
                    behavior: prefersReducedMotion ? 'auto' : 'smooth',
                    block: 'start',
                  });
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FFB238] py-2 text-xs font-bold text-[#14161B] hover:brightness-105 transition-[filter]"
              >
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                Open fare estimator
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
