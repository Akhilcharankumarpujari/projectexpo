import { useEffect, useRef, useState } from 'react';

/**
 * Magic UI-style Highlighter (zero extra dependencies).
 * Animates a hand-drawn marker highlight or underline when scrolled into view.
 */
export function Highlighter({
  children,
  action = 'highlight',
  color = '#FDE68A',
  delay = 0,
  duration = 650,
  className = '',
}) {
  const ref = useRef(null);
  const [drawn, setDrawn] = useState(() => {
    if (typeof window === 'undefined') return true;
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || drawn) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setDrawn(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setDrawn(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [drawn]);

  if (action === 'underline') {
    return (
      <span ref={ref} className={`relative inline-block ${className}`}>
        <span className="relative z-10">{children}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 120 12"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -bottom-1 left-0 h-[0.26em] w-full overflow-visible"
        >
          <path
            d="M2 8.2C28 3.6 74 2.8 118 6.8"
            fill="none"
            stroke={color}
            strokeWidth="4.2"
            strokeLinecap="round"
            style={{
              strokeDasharray: 130,
              strokeDashoffset: drawn ? 0 : 130,
              transition: `stroke-dashoffset ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
            }}
          />
          <path
            d="M5 10.2C36 6.8 82 6.2 115 9.1"
            fill="none"
            stroke={color}
            strokeOpacity="0.45"
            strokeWidth="2.2"
            strokeLinecap="round"
            style={{
              strokeDasharray: 130,
              strokeDashoffset: drawn ? 0 : 130,
              transition: `stroke-dashoffset ${duration + 120}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay + 90}ms`,
            }}
          />
        </svg>
      </span>
    );
  }

  return (
    <span ref={ref} className={`relative inline-block px-1 -mx-1 ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 120 36"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -inset-y-0.5 inset-x-0 z-0 h-[calc(100%+4px)] w-full"
        style={{
          clipPath: drawn ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)',
          transition: `clip-path ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
        }}
      >
        <path
          d="M2 6C28 2.5 88 3 118 4.5L119 29.5C90 32.5 32 33 1 30Z"
          fill={color}
          opacity="0.9"
        />
      </svg>
      <span className="relative z-10">{children}</span>
    </span>
  );
}

export default Highlighter;
