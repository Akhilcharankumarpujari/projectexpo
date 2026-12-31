import { useMemo } from 'react';

/**
 * Magic UI-style Meteors (zero extra dependencies).
 * Uses deterministic pseudo-random positions so renders stay stable without flicker.
 */
export function Meteors({
  number = 24,
  className = '',
  travel = 520,
  minLength = 44,
  maxLength = 88,
  maxDelay = 4.2,
  minDuration = 2.8,
  durationSpread = 3.4,
}) {
  const meteors = useMemo(
    () =>
      Array.from({ length: number }, (_, idx) => {
        // Deterministic hash so SSR/re-renders never jump
        const seed1 = Math.sin(idx * 12.9898 + 1.23) * 43758.5453;
        const seed2 = Math.sin(idx * 78.233 + 4.56) * 43758.5453;
        const seed3 = Math.sin(idx * 39.425 + 7.89) * 43758.5453;
        const r1 = seed1 - Math.floor(seed1);
        const r2 = seed2 - Math.floor(seed2);
        const r3 = seed3 - Math.floor(seed3);

        return {
          id: idx,
          top: `${Math.round(r1 * 45 - 12)}%`,
          left: `${Math.round(r2 * 125 - 5)}%`,
          delay: `${(r3 * maxDelay).toFixed(2)}s`,
          duration: `${(minDuration + r1 * durationSpread).toFixed(2)}s`,
          length: `${minLength + Math.round(r2 * Math.max(0, maxLength - minLength))}px`,
        };
      }),
    [number, minLength, maxLength, maxDelay, minDuration, durationSpread]
  );

  return (
    <div
      aria-hidden="true"
      style={{ '--meteor-travel': `-${Math.abs(travel)}px` }}
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {meteors.map((m) => (
        <span
          key={m.id}
          style={{
            top: m.top,
            left: m.left,
            animationDelay: m.delay,
            animationDuration: m.duration,
          }}
          className="animate-meteor absolute h-[2px] w-[2px] rounded-full bg-white shadow-[0_0_0_1px_rgba(255,255,255,0.2),0_0_6px_rgba(253,230,138,0.65)]"
        >
          <span
            style={{ width: m.length }}
            className="pointer-events-none absolute left-0 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-white/90 via-sky-200/50 to-transparent"
          />
        </span>
      ))}
    </div>
  );
}

export default Meteors;
