import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const RAIL_SECTIONS = [
  { id: 'compare', numeral: 'Top', label: 'Hero map' },
  { id: 'how-it-works', numeral: 'I', label: 'Route' },
  { id: 'providers', numeral: 'II', label: '6 Apps' },
  { id: 'cities', numeral: 'III', label: 'Cities' },
  { id: 'city-accordion', numeral: 'IV', label: 'Explorer' },
  { id: 'fare-calculator', numeral: 'V', label: 'Calculator' },
  { id: 'disclaimer', numeral: 'End', label: 'Disclaimer' },
];

export function SectionRail() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeId, setActiveId] = useState('compare');

  useEffect(() => {
    const entriesMap = RAIL_SECTIONS.map((s) => ({
      id: s.id,
      el: document.getElementById(s.id),
    })).filter((item): item is { id: string; el: HTMLElement } =>
      Boolean(item.el)
    );

    if (entriesMap.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: '-38% 0px -45% 0px', threshold: 0.02 }
    );

    entriesMap.forEach((item) => io.observe(item.el));
    return () => io.disconnect();
  }, []);

  const jumpTo = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <nav
      aria-label="Page section spine"
      className="hidden xl:flex fixed right-3 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-1.5"
    >
      {RAIL_SECTIONS.map((item) => {
        const active = activeId === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => jumpTo(item.id)}
            aria-label={`Jump to ${item.label}`}
            aria-current={active ? 'location' : undefined}
            className={`group flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-bold tracking-wider transition-all ${
              active
                ? 'bg-[#14161B] text-[#F6B51E] shadow-sm'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span
              className={`overflow-hidden transition-all duration-200 whitespace-nowrap ${
                active ? 'max-w-[68px] opacity-100' : 'max-w-0 opacity-0 group-hover:max-w-[68px] group-hover:opacity-100'
              }`}
            >
              {item.label}
            </span>
            <span className="tabular-nums">{item.numeral}</span>
            <span
              aria-hidden="true"
              className={`h-1.5 rounded-full transition-all ${
                active ? 'w-3 bg-[#F6B51E]' : 'w-1.5 bg-[var(--border-strong)] group-hover:bg-[#F6B51E]'
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
}
