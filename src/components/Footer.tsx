import { useId } from 'react';
import { ArrowUp } from 'lucide-react';

export function Footer() {
  const clipId = useId();

  const scrollToTop = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  return (
    <footer
      id="disclaimer"
      className="mt-auto border-t border-[var(--border-subtle)] bg-[#14161B] text-[#F8F5EE]"
    >
      <div className="mx-auto max-w-[1280px] px-4 pt-8 pb-6 sm:px-8 lg:px-14 space-y-6">
        <div className="rounded-2xl border border-[#2A2D36] bg-[#191C24] p-4 sm:p-5 text-xs leading-relaxed text-[#B8BCC6] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
            <p className="font-semibold text-white">
              Fare estimation &amp; booking disclaimer
            </p>
            <div className="flex items-center gap-2">
              <a
                href="#how-it-works"
                className="rounded-lg border border-[#2F333E] bg-[#222631] px-2.5 py-1 text-[11px] font-semibold text-[#F8F5EE] hover:border-[#F6B51E] transition-colors"
              >
                Replay story
              </a>
              <a
                href="#fare-calculator"
                className="rounded-lg border border-[#2F333E] bg-[#222631] px-2.5 py-1 text-[11px] font-semibold text-[#F8F5EE] hover:border-[#F6B51E] transition-colors"
              >
                Edit trip
              </a>
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F6B51E] px-2.5 py-1 text-[11px] font-bold text-[#14161B] hover:brightness-105 transition-[filter]"
              >
                <ArrowUp className="h-3 w-3" aria-hidden="true" />
                Top
              </button>
            </div>
          </div>
          <p>
            All fares and pickup ETAs shown on RideCompare are{' '}
            <strong className="font-semibold text-white">
              estimated fares
            </strong>{' '}
            calculated locally using an open deterministic formula. They are{' '}
            <strong className="font-semibold text-white">
              not live pricing
            </strong>{' '}
            scraped from or provided by Uber, Ola, Rapido, Namma Yatri, inDrive,
            or BluSmart. Always confirm the final price and availability in each
            provider&apos;s own app before booking. RideCompare is an independent
            tool and is not affiliated with, endorsed by, or connected to any of
            these companies.
          </p>
          <p>
            Booking happens on the provider&apos;s own app — pickup and drop may
            need to be re-entered there, since we don&apos;t have access to
            their private booking APIs.
          </p>
        </div>

        {/* Oversized Wordmark Cutout Mask over Paper Street Map (inspired by editorial showcase) */}
        <div className="relative overflow-hidden rounded-2xl border border-[#262932] bg-[#0F1115] px-3 pt-4 pb-3 sm:px-6 sm:pt-6">
          <div className="mb-1 flex items-center justify-between text-[10.5px] font-bold tracking-[0.2em] uppercase text-[#9EA3AE]">
            <span>6 Apps · 9 Tiers · Zero Login</span>
            <span className="text-[#F6B51E]">Every ride app. One price.</span>
          </div>

          <svg
            viewBox="0 0 1000 175"
            className="w-full h-auto"
            role="img"
            aria-label="RideCompare"
          >
            <defs>
              <clipPath id={clipId}>
                <text
                  x="500"
                  y="142"
                  textAnchor="middle"
                  fontFamily="Sora, system-ui, sans-serif"
                  fontWeight="800"
                  fontSize="148"
                  letterSpacing="-5"
                >
                  RideCompare
                </text>
              </clipPath>
            </defs>

            <g clipPath={`url(#${clipId})`}>
              {/* Warm Cream & Amber City Map Backdrop inside Wordmark */}
              <rect x="0" y="0" width="1000" height="175" fill="#EFE8DC" />

              {/* Tilted Paper City Streets */}
              <g
                transform="rotate(-10 500 90)"
                stroke="#FFFFFF"
                strokeWidth="12"
              >
                <line x1="-80" y1="30" x2="1080" y2="30" />
                <line x1="-80" y1="95" x2="1080" y2="95" />
                <line x1="-80" y1="160" x2="1080" y2="160" />
                <line x1="120" y1="-60" x2="120" y2="250" />
                <line x1="290" y1="-60" x2="290" y2="250" />
                <line x1="460" y1="-60" x2="460" y2="250" />
                <line x1="630" y1="-60" x2="630" y2="250" />
                <line x1="800" y1="-60" x2="800" y2="250" />
              </g>

              {/* Soft Parks & River Wash */}
              <path
                d="M 20 165 C 240 120, 480 40, 980 25"
                fill="none"
                stroke="#C3D9E4"
                strokeWidth="26"
                strokeOpacity="0.85"
              />
              <rect
                x="620"
                y="70"
                width="90"
                height="48"
                rx="8"
                fill="#D7E4C4"
              />

              {/* Bold Marigold Route Line across the Letters */}
              <path
                d="M 45 130 C 230 45, 470 155, 720 62 C 830 22, 910 85, 955 58"
                fill="none"
                stroke="#F6B51E"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <circle cx="155" cy="94" r="10" fill="#14161B" />
              <circle cx="155" cy="94" r="4" fill="#F6B51E" />
              <circle cx="720" cy="62" r="10" fill="#14161B" />
              <circle cx="720" cy="62" r="4" fill="#F6B51E" />
            </g>
          </svg>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#242730] pt-2.5 text-[11px] text-[#8E94A0]">
            <span>Bengaluru · Mumbai · Delhi NCR · Hyderabad · Chennai · Pune · Kolkata</span>
            <span>Client-side transparent comparison</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
