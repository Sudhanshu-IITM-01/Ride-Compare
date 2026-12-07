import { motion, useReducedMotion } from 'framer-motion';
import { BatteryFull, Flag, MapPin, Signal, Wifi } from 'lucide-react';

const SAMPLE_ESTIMATES = [
  { name: 'Rapido Bike', eta: '3 min', fare: '₹165', color: '#FACC15' },
  { name: 'Namma Yatri', eta: '3 min', fare: '₹215', color: '#F97316' },
  { name: 'Uber Go', eta: '7 min', fare: '₹405', color: '#276EF1' },
];

export function PhoneMockup() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative flex justify-center lg:justify-end">
      {/* Subtle warm halo behind the phone */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-4 -inset-x-6 rounded-full bg-[radial-gradient(closest-side,rgba(246,181,30,0.28),transparent)] blur-xl"
      />

      {/* Phone frame entrance: soft drop + fade (y: -40 -> 0, opacity 0 -> 1, spring 120/16) */}
      <motion.div
        initial={prefersReducedMotion ? false : { y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 120, damping: 16 }
        }
        className="relative w-[272px] sm:w-[292px] rounded-[44px] p-[7px] shadow-[0_50px_85px_-38px_rgba(60,45,20,0.48),0_20px_38px_-24px_rgba(60,45,20,0.4)]"
        style={{
          background:
            'linear-gradient(150deg, #d8c9b1 0%, #8a7b67 22%, #3b352e 52%, #a8977c 100%)',
        }}
      >
        {/* Inner dark bezel */}
        <div className="rounded-[38px] bg-[#0d0e10] p-[6px]">
          {/* Phone screen */}
          <div className="relative aspect-[0.47] overflow-hidden rounded-[32px] bg-[#ECE6DA] text-[#14161B]">
            {/* Simplified zoomed/recolored city grid for app feel */}
            <svg
              viewBox="0 0 300 620"
              className="absolute inset-0 h-full w-full"
              fill="none"
              aria-hidden="true"
            >
              <rect width="300" height="620" fill="#ECE6DA" />
              {/* Park patches */}
              <g transform="translate(150 280) rotate(-12)">
                <rect x="-130" y="-120" width="90" height="44" rx="5" fill="#D7E4C4" />
                <rect x="45" y="-30" width="84" height="44" rx="5" fill="#D7E4C4" />
                <rect x="-95" y="75" width="76" height="42" rx="5" fill="#D7E4C4" />
              </g>
              {/* River */}
              <path
                d="M -20 420 C 70 360, 175 310, 320 205"
                stroke="#C3D9E4"
                strokeWidth="30"
                strokeLinecap="round"
              />
              {/* Zoomed app streets */}
              <g transform="translate(150 280) rotate(-12)">
                {[-3, -2, -1, 0, 1, 2, 3].map((k) => {
                  const pos = k * 52;
                  const isAvenue = k % 2 === 0;
                  return (
                    <g key={k}>
                      <line
                        x1={pos}
                        x2={pos}
                        y1={-360}
                        y2={360}
                        stroke="#FFFFFF"
                        strokeWidth={isAvenue ? 14 : 8}
                      />
                      <line
                        x1={-260}
                        x2={260}
                        y1={pos}
                        y2={pos}
                        stroke="#FFFFFF"
                        strokeWidth={isAvenue ? 14 : 8}
                      />
                    </g>
                  );
                })}
              </g>

              {/* Subtle district labels */}
              <text
                x="78"
                y="186"
                fontSize="8.5"
                fontWeight="700"
                letterSpacing="0.06em"
                fill="#14161B"
                fillOpacity="0.42"
              >
                INDIRANAGAR
              </text>
              <text
                x="185"
                y="344"
                fontSize="8.5"
                fontWeight="700"
                letterSpacing="0.06em"
                fill="#14161B"
                fillOpacity="0.42"
              >
                KORAMANGALA
              </text>

              {/* Route base guide */}
              <path
                d="M 86 218 C 102 265, 168 258, 210 318"
                stroke="#14161B"
                strokeOpacity="0.16"
                strokeWidth="4"
                strokeDasharray="3 6"
                strokeLinecap="round"
              />

              {/* Animated route line from Pickup pin to Drop pin:
                  duration 900ms, cubic-bezier(0.22,1,0.36,1), starting 300ms after phone entrance */}
              <motion.path
                d="M 86 218 C 102 265, 168 258, 210 318"
                stroke="#F6B51E"
                strokeWidth="4.5"
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1"
                initial={
                  prefersReducedMotion
                    ? { strokeDashoffset: 0 }
                    : { strokeDashoffset: 1 }
                }
                animate={{ strokeDashoffset: 0 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.9,
                  delay: prefersReducedMotion ? 0 : 1.0,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            </svg>

            {/* Pickup pin */}
            <div
              className="absolute left-[28.5%] top-[35.2%] -translate-x-1/2 -translate-y-full flex flex-col items-center"
              aria-hidden="true"
            >
              <span className="mb-1 rounded-full bg-[#14161B] px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                Pickup
              </span>
              <span className="grid h-4 w-4 place-items-center rounded-full border-2 border-[#14161B] bg-[#FFFFFF]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#14161B]" />
              </span>
              <span className="h-2 w-[2px] bg-[#14161B]" />
            </div>

            {/* Drop pin */}
            <div
              className="absolute left-[70%] top-[51.3%] -translate-x-1/2 -translate-y-full flex flex-col items-center"
              aria-hidden="true"
            >
              <span className="mb-1 rounded-full bg-[#F6B51E] px-2 py-0.5 text-[10px] font-bold text-[#14161B] shadow-sm">
                Drop
              </span>
              <span className="grid h-4 w-4 place-items-center rounded-full border-2 border-[#14161B] bg-[#F6B51E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#14161B]" />
              </span>
              <span className="h-2 w-[2px] bg-[#14161B]" />
            </div>

            {/* Top fade + iOS status bar + Dynamic Island */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[132px]"
              style={{
                background:
                  'linear-gradient(to bottom, #FFFFFF 36%, rgba(255,255,255,0.72) 72%, transparent)',
              }}
            />
            <div className="relative z-10 flex items-center justify-between px-5 pt-2.5 text-[10.5px] font-semibold text-[#14161B]">
              <span>9:41</span>
              <span className="h-[18px] w-[66px] rounded-full bg-black" />
              <span className="flex items-center gap-1">
                <Signal className="h-3 w-3" aria-hidden="true" />
                <Wifi className="h-3 w-3" aria-hidden="true" />
                <BatteryFull className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>

            {/* App top search card */}
            <div className="relative z-10 mx-3 mt-2.5">
              <div className="flex items-center justify-between px-1 mb-1.5">
                <span className="flex items-center gap-1.5 font-display text-xs font-bold tracking-tight">
                  <span className="grid h-4 w-4 place-items-center rounded bg-[#F6B51E] text-[8px] font-extrabold text-[#14161B]">
                    R
                  </span>
                  RideCompare
                </span>
                <span className="rounded-full bg-[#FDEFC8] px-2 py-0.5 text-[9.5px] font-semibold text-[#14161B]">
                  BLR
                </span>
              </div>

              <div className="rounded-xl border border-black/10 bg-white px-2.5 py-2 shadow-[0_8px_18px_-12px_rgba(20,22,27,0.4)]">
                <div className="flex items-center gap-2 text-[11px]">
                  <MapPin className="h-3 w-3 shrink-0 text-[#14161B]" aria-hidden="true" />
                  <span className="truncate font-semibold">Indiranagar Metro</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2 border-t border-black/10 pt-1.5 text-[11px]">
                  <Flag className="h-3 w-3 shrink-0 text-[#F6B51E]" aria-hidden="true" />
                  <span className="truncate font-semibold">Koramangala 4th Block</span>
                </div>
              </div>
            </div>

            {/* Bottom ranked preview sheet inside phone */}
            <div className="absolute inset-x-0 bottom-0 z-10 rounded-t-[20px] bg-white px-3 pt-2 pb-3 shadow-[0_-12px_24px_-16px_rgba(20,22,27,0.35)]">
              <span
                aria-hidden="true"
                className="mx-auto mb-2 block h-1 w-7 rounded-full bg-black/15"
              />
              <div className="flex items-baseline justify-between mb-2">
                <span className="font-display text-xs font-bold">Best estimates</span>
                <span className="text-[10px] font-medium text-[#6B6F77]">
                  Save ₹240+
                </span>
              </div>
              <div className="space-y-1.5">
                {SAMPLE_ESTIMATES.map((item, idx) => (
                  <div
                    key={item.name}
                    className={`relative flex items-center justify-between overflow-hidden rounded-lg border px-2.5 py-1.5 text-[11px] ${
                      idx === 0
                        ? 'border-[#F6B51E] bg-[#FDEFC8]/45'
                        : 'border-black/10 bg-[#F8F5EE]/70'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-1"
                      style={{ backgroundColor: item.color }}
                    />
                    <div className="pl-1.5">
                      <span className="font-semibold text-[#14161B]">{item.name}</span>
                      <span className="ml-1.5 text-[10px] text-[#6B6F77]">
                        {item.eta}
                      </span>
                    </div>
                    <span className="font-display font-bold text-[#14161B] tabular-nums">
                      {item.fare}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
