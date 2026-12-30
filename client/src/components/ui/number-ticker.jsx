import { useEffect, useRef, useState } from 'react';

/**
 * Magic UI-style NumberTicker (zero extra dependencies).
 * Animates a number using a damped spring curve when visible in the viewport,
 * formatted with `Intl.NumberFormat` (default `en-IN` for Indian grouping).
 */
export function NumberTicker({
  value,
  startValue = 0,
  direction = 'up',
  delay = 0, // seconds (matches Magic UI prop)
  decimalPlaces = 0,
  locale = 'en-IN',
  prefix = '',
  suffix = '',
  active,
  className = '',
}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(Boolean(active));
  const [ready, setReady] = useState(() => {
    if (typeof window === 'undefined') return true;
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  });

  const from = direction === 'down' ? value : startValue;
  const to = direction === 'down' ? startValue : value;

  useEffect(() => {
    if (typeof active === 'boolean') {
      setInView(active);
      return undefined;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [active]);

  useEffect(() => {
    if (!inView || ready) return undefined;
    const ms = Math.max(0, delay * 1000);
    const timer = setTimeout(() => setReady(true), ms);
    return () => clearTimeout(timer);
  }, [inView, delay, ready]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const formatter = new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimalPlaces,
      maximumFractionDigits: decimalPlaces,
    });

    const format = (num) => `${prefix}${formatter.format(num)}${suffix}`;

    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = format(to);
      return undefined;
    }

    if (!ready) {
      el.textContent = format(from);
      return undefined;
    }

    // Two-phase dramatic slow-down: fast to ~87% (e.g. 65 of 75),
    // then visibly decelerates step-by-step over the final ~13%.
    const splitRatio = 0.87;
    const fastPhaseMs = 650;
    const slowPhaseMs = 2200;
    const totalMs = fastPhaseMs + slowPhaseMs;
    const splitValue = from + (to - from) * splitRatio;
    const startTime = performance.now();
    let rafId = 0;
    let lastRendered = null;

    const step = (now) => {
      const elapsed = Math.min(now - startTime, totalMs);
      let current;

      if (elapsed <= fastPhaseMs) {
        const p = elapsed / fastPhaseMs;
        current = from + (splitValue - from) * (1 - Math.pow(1 - p, 2));
      } else {
        const p = (elapsed - fastPhaseMs) / slowPhaseMs;
        current = splitValue + (to - splitValue) * (1 - Math.pow(1 - p, 3));
      }

      const display =
        decimalPlaces > 0 ? Number(current.toFixed(decimalPlaces)) : Math.round(current);

      if (display !== lastRendered) {
        lastRendered = display;
        el.textContent = format(display);
      }

      if (elapsed < totalMs) {
        rafId = requestAnimationFrame(step);
      } else {
        el.textContent = format(to);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [from, to, ready, decimalPlaces, locale, prefix, suffix]);

  const initialText = `${prefix}${new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  }).format(ready ? to : from)}${suffix}`;

  return (
    <span ref={ref} className={`inline-block tabular-nums ${className}`}>
      {initialText}
    </span>
  );
}

export default NumberTicker;
