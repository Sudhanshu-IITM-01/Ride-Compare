import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';

/**
 * Counts up an integer display value using Framer Motion, respecting reduced-motion preferences.
 */
export function useCountUp(target: number, resetKey?: number): number {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(prefersReducedMotion ? target : 0);
  const lastResetKeyRef = useRef<number | undefined>(resetKey);
  const currentValueRef = useRef<number>(prefersReducedMotion ? target : 0);

  useEffect(() => {
    if (prefersReducedMotion) {
      currentValueRef.current = target;
      setDisplay(target);
      return;
    }

    const isNewSearch = lastResetKeyRef.current !== resetKey;
    lastResetKeyRef.current = resetKey;
    const from = isNewSearch ? 0 : currentValueRef.current;

    const controls = animate(from, target, {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        const rounded = Math.round(latest);
        currentValueRef.current = rounded;
        setDisplay(rounded);
      },
    });

    return () => controls.stop();
  }, [target, resetKey, prefersReducedMotion]);

  return display;
}
