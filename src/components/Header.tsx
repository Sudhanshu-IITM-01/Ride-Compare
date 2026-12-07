import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Moon, Sun, User, Wallet } from 'lucide-react';

interface HeaderProps {
  theme: 'dark' | 'light';
  walletBalance: number | null;
  userName: string | null;
  onToggleTheme: () => void;
  onOpenWallet: () => void;
  onOpenAccount: () => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '#compare', active: true },
  { label: 'How it works', href: '#how-it-works', active: false },
  { label: 'Cities', href: '#cities', active: false },
  { label: 'Calculator', href: '#fare-calculator', active: false },
];

export function Header({
  theme,
  walletBalance,
  userName,
  onToggleTheme,
  onOpenWallet,
  onOpenAccount,
}: HeaderProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const prefersReducedMotion = useReducedMotion();

  return (
    <header className="sticky top-0 z-40 w-full px-3 pt-3 sm:px-6">
      <div className="mx-auto max-w-[1280px]">
        <nav
          aria-label="Primary"
          className="flex h-[60px] items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-3.5 sm:px-5 backdrop-blur-xl shadow-[0_12px_30px_-20px_rgba(60,45,20,0.35)]"
        >
          <a
            href="#top"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-[#14161B]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                <path
                  d="M12 4.8a6.4 6.4 0 0 0-1.6 12.6l3.1 2.4.4-2.6A6.4 6.4 0 0 0 12 4.8Z"
                  fill="currentColor"
                />
                <circle cx="12" cy="11.2" r="2.3" fill="var(--accent)" />
              </svg>
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
              RideCompare
            </span>
          </a>

          <ul
            onPointerLeave={() => setHoveredIdx(null)}
            className="hidden md:flex items-center gap-0.5 list-none m-0 p-0"
          >
            {NAV_LINKS.map((link, idx) => (
              <li key={link.label} className="relative">
                {hoveredIdx === idx && !prefersReducedMotion && (
                  <motion.span
                    layoutId="rc-nav-hover"
                    aria-hidden="true"
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    className="absolute inset-0 rounded-[10px] bg-[#14161B]/5 dark:bg-white/10"
                  />
                )}
                <a
                  href={link.href}
                  onPointerEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  className={`relative inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-sm font-medium transition-colors ${
                    link.active || hoveredIdx === idx
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {link.active && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                    />
                  )}
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenWallet}
              aria-label="Open wallet and balance"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F6B51E]/55 bg-[#FDEFC8] px-2.5 py-1.5 text-xs font-bold text-[#14161B] hover:brightness-95 transition-[filter] tabular-nums"
            >
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{walletBalance !== null ? `₹${walletBalance}` : 'Wallet'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAccount}
              aria-label="Account, bookings and saved trips"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
            >
              <User className="h-3.5 w-3.5 text-[#F6B51E]" aria-hidden="true" />
              <span className="max-w-[78px] truncate">
                {userName ? userName : 'Sign in'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[var(--text-primary)]" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>

            <a
              href="#fare-calculator"
              className="hidden sm:inline-flex h-9 items-center rounded-xl bg-[var(--accent-bg)] px-3.5 text-xs font-semibold text-[var(--accent-text-on-bg)] hover:opacity-90 transition-opacity"
            >
              Compare fares
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
