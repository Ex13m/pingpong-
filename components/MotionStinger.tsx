import React, { useEffect, useState } from 'react';

interface MotionStingerProps {
  triggerKey: string;
  label: string;
  accentHex: string;
  isIgor?: boolean;
}

/**
 * Brief non-blocking Remotion-style diagonal broadcast wipe transition
 * when switching games or modes. Pure transform/opacity (zero layout shift).
 */
export const MotionStinger: React.FC<MotionStingerProps> = ({
  triggerKey,
  label,
  accentHex,
  isIgor = false,
}) => {
  const [visibleKey, setVisibleKey] = useState<string | null>(null);
  const firstMountRef = React.useRef(true);

  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    setVisibleKey(triggerKey);
    const id = window.setTimeout(() => {
      setVisibleKey((curr) => (curr === triggerKey ? null : curr));
    }, 390);
    return () => window.clearTimeout(id);
  }, [triggerKey]);

  if (!visibleKey) return null;

  const sweepColor = isIgor ? '#F43F5E' : accentHex;

  return (
    <div
      key={visibleKey}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden flex items-center justify-center"
    >
      <div
        className="motion-stinger-bar w-[130vw] h-24 sm:h-28 flex items-center justify-center shadow-2xl"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${sweepColor}dd 22%, ${sweepColor} 50%, ${sweepColor}dd 78%, transparent 100%)`,
        }}
      >
        <span className="font-arcade text-sm sm:text-xl tracking-widest text-[#120d08] drop-shadow-sm uppercase px-6 truncate">
          {label}
        </span>
      </div>
    </div>
  );
};
