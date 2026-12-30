import { createContext, useContext, useEffect, useRef, useState } from 'react';

const ScrollVelocityContext = createContext({
  getVelocity: () => 0,
});

/**
 * Magic UI-style ScrollVelocityContainer (zero extra dependencies).
 * Measures smoothed vertical scroll velocity and shares it with child rows
 * without triggering React re-renders on every frame.
 */
export function ScrollVelocityContainer({ children, className = '' }) {
  const velocityRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    let lastY = window.scrollY;
    let lastTime = performance.now();
    let rafId = 0;

    const handleScroll = () => {
      const now = performance.now();
      const y = window.scrollY;
      const dt = Math.max(now - lastTime, 8);
      const instantVelocity = (y - lastY) / dt; // px/ms
      // Smooth boost clamped so wild wheel flicks stay readable
      const clamped = Math.max(-4.5, Math.min(4.5, instantVelocity * 2.2));
      velocityRef.current = velocityRef.current * 0.4 + clamped * 0.6;
      lastY = y;
      lastTime = now;
    };

    const decay = () => {
      velocityRef.current *= 0.92;
      if (Math.abs(velocityRef.current) < 0.01) {
        velocityRef.current = 0;
      }
      rafId = requestAnimationFrame(decay);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    rafId = requestAnimationFrame(decay);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const contextValue = useRef({
    getVelocity: () => velocityRef.current,
  });

  return (
    <ScrollVelocityContext.Provider value={contextValue.current}>
      <div className={`relative w-full overflow-hidden ${className}`}>{children}</div>
    </ScrollVelocityContext.Provider>
  );
}

/**
 * Single horizontally looping row whose speed and direction react to scroll velocity.
 * `baseVelocity` is measured in % of one half-track per second (e.g. 20 = steady, gentle loop).
 */
export function ScrollVelocityRow({
  children,
  baseVelocity = 20,
  direction = 1,
  repeats = 4,
  className = '',
  itemClassName = '',
}) {
  const { getVelocity } = useContext(ScrollVelocityContext);
  const trackRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return undefined;

    let rafId = 0;
    let lastTime = performance.now();
    let offset = 0; // percentage in [-50, 0)
    let dirFactor = direction >= 0 ? 1 : -1;

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const vel = getVelocity();
      if (vel < -0.08) {
        dirFactor = -1 * (direction >= 0 ? 1 : -1);
      } else if (vel > 0.08) {
        dirFactor = 1 * (direction >= 0 ? 1 : -1);
      }

      const speedBoost = Math.abs(vel) * 2.0;
      const moveBy = dirFactor * baseVelocity * (1 + speedBoost) * dt;
      offset -= moveBy;

      // Seamless wrap across 2 identical halves (-50% .. 0%)
      if (offset <= -50) offset += 50;
      if (offset > 0) offset -= 50;

      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${offset}%, 0, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [baseVelocity, direction, getVelocity, reducedMotion]);

  if (reducedMotion) {
    return (
      <div className={`flex w-full items-center justify-center whitespace-nowrap ${className}`}>
        <span className={`inline-flex items-center ${itemClassName}`}>{children}</span>
      </div>
    );
  }

  const items = Array.from({ length: repeats }, (_, idx) => idx);

  return (
    <div className={`flex w-full overflow-hidden whitespace-nowrap ${className}`}>
      <div ref={trackRef} className="flex w-max shrink-0 will-change-transform">
        {/* Half A */}
        <div className="flex shrink-0 items-center">
          {items.map((idx) => (
            <span key={`a-${idx}`} className={`inline-flex shrink-0 items-center ${itemClassName}`}>
              {children}
            </span>
          ))}
        </div>
        {/* Half B (identical duplicate for seamless wrap) */}
        <div className="flex shrink-0 items-center" aria-hidden="true">
          {items.map((idx) => (
            <span key={`b-${idx}`} className={`inline-flex shrink-0 items-center ${itemClassName}`}>
              {children}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ScrollVelocityRow;
