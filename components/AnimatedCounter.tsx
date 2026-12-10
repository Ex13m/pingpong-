import React, { useEffect, useRef, useState } from 'react';

interface AnimatedCounterProps {
  value: number;
  className?: string;
  suffix?: string;
}

/**
 * Remotion-style spring-interpolated tabular numeral counter.
 * Smoothly rolls numbers using compositor-friendly 60fps easing.
 */
export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  className = '',
  suffix = '',
}) => {
  const [display, setDisplay] = useState<number>(value);
  const currentRef = useRef<number>(value);

  useEffect(() => {
    const startVal = currentRef.current;
    const diff = value - startVal;
    if (diff === 0) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      currentRef.current = value;
      setDisplay(value);
      return;
    }

    const duration = Math.min(520, Math.max(220, Math.abs(diff) * 0.08));
    const started = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - started) / duration);
      // Smooth Remotion ease-out-expo curve
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      const next = Math.round(startVal + diff * eased);
      currentRef.current = next;
      setDisplay(next);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return (
    <span className={`font-mono-tabular ${className}`}>
      {display.toLocaleString('ru-RU')}
      {suffix}
    </span>
  );
};
