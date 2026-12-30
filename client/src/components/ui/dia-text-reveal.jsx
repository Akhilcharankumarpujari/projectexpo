import { useEffect, useRef, useState } from 'react';

/**
 * Magic UI-style DiaTextReveal (zero extra dependencies).
 * Sweeps a diagonal multi-color gradient ribbon across `text` to reveal it
 * cleanly into `baseColor` when scrolled into view.
 */
export function DiaTextReveal({
  text,
  colors = ['#A97CF8', '#F38CB8', '#FDCC92'],
  baseColor = '#0B2253',
  duration = 1100,
  delay = 280,
  as: Component = 'span',
  className = '',
}) {
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(() => {
    if (typeof window === 'undefined') return true;
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || revealed) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return undefined;
    }

    // Wait until the heading is comfortably scrolled into view so the sweep is noticed
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.6, rootMargin: '0px 0px -18% 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [revealed]);

  const [c1 = '#A97CF8', c2 = '#F38CB8', c3 = '#FDCC92'] = colors;
  const gradient = `linear-gradient(110deg, ${baseColor} 0%, ${baseColor} 32%, ${c1} 42%, ${c2} 52%, ${c3} 62%, transparent 72%, transparent 100%)`;

  return (
    <Component
      ref={ref}
      style={{
        backgroundImage: gradient,
        backgroundSize: '320% 100%',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: revealed ? '0% 0%' : '100% 0%',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: 'transparent',
        transition: `background-position ${duration}ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
      }}
      className={`inline-block will-change-[background-position] ${className}`}
    >
      {text}
    </Component>
  );
}

export default DiaTextReveal;
