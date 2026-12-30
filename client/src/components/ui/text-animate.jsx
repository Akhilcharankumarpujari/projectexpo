import { useEffect, useRef, useState } from 'react';

const ANIMATION_CLASS = {
  blurIn: 'animate-blur-in',
  blurInUp: 'animate-blur-in-up',
};

/**
 * Magic UI-style TextAnimate (zero extra dependencies, IntersectionObserver `once` support).
 * Supports `animation="blurIn"` (default whole-text or by word/character) and `animation="blurInUp"`.
 */
export function TextAnimate({
  children,
  animation = 'blurIn',
  by = 'text',
  once = true,
  delay = 0,
  duration = 650,
  stagger = 45,
  as: Component = 'span',
  className = '',
  segmentClassName = '',
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setVisible(false);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once, visible]);

  const animClass = ANIMATION_CLASS[animation] || 'animate-blur-in';

  // Whole-text mode (default for blurIn) — works cleanly with string or rich JSX children
  if (by === 'text') {
    return (
      <Component
        ref={ref}
        className={`${visible ? animClass : 'opacity-0'} ${className}`}
        style={
          visible
            ? {
                animationDelay: `${delay}ms`,
                animationDuration: `${duration}ms`,
              }
            : undefined
        }
      >
        {children}
      </Component>
    );
  }

  const text = typeof children === 'string' ? children : String(children ?? '');
  const segments = by === 'word' ? text.split(/(\s+)/) : Array.from(text);

  return (
    <Component ref={ref} className={className} aria-label={text}>
      {segments.map((segment, index) => {
        const isSpace = /^\s+$/.test(segment);
        if (isSpace) {
          return (
            <span key={`sp-${index}`} aria-hidden="true">
              {segment === ' ' ? '\u00A0' : segment}
            </span>
          );
        }
        return (
          <span
            key={`${segment}-${index}`}
            aria-hidden="true"
            className={`${visible ? animClass : 'inline-block opacity-0'} ${segmentClassName}`}
            style={
              visible
                ? {
                    animationDelay: `${delay + index * stagger}ms`,
                    animationDuration: `${duration}ms`,
                  }
                : undefined
            }
          >
            {segment}
          </span>
        );
      })}
    </Component>
  );
}

export default TextAnimate;
