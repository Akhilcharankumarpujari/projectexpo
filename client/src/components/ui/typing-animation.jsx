import { useEffect, useState } from 'react';

/**
 * Magic UI-style TypingAnimation (zero extra dependencies, CLS-safe).
 * Types out `children` character-by-character with an optional blinking cursor,
 * while reserving the full line height so surrounding content never jumps.
 */
export function TypingAnimation({
  children,
  className = '',
  duration = 55,
  delay = 150,
  as: Component = 'span',
  showCursor = true,
  blinkCursor = true,
  hideCursorOnComplete = false,
  skipAnimation = false,
  cursorClassName = '',
}) {
  const fullText = typeof children === 'string' ? children : String(children ?? '');
  const [displayedCount, setDisplayedCount] = useState(() => {
    if (skipAnimation || typeof window === 'undefined') return fullText.length;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? fullText.length
      : 0;
  });

  useEffect(() => {
    if (
      skipAnimation ||
      (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    ) {
      setDisplayedCount(fullText.length);
      return undefined;
    }

    setDisplayedCount(0);
    let intervalId;

    const timeoutId = setTimeout(() => {
      intervalId = setInterval(() => {
        setDisplayedCount((prev) => {
          if (prev >= fullText.length) {
            clearInterval(intervalId);
            return prev;
          }
          return prev + 1;
        });
      }, duration);
    }, delay);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [fullText, duration, delay, skipAnimation]);

  const isComplete = displayedCount >= fullText.length;
  const visibleText = fullText.slice(0, displayedCount);
  const shouldRenderCursor = !skipAnimation && showCursor && (!hideCursorOnComplete || !isComplete);

  return (
    <Component className={`relative inline-grid ${className}`}>
      {/* Invisible full text reserves exact width/height to prevent layout shift */}
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 select-none">
        {fullText}
      </span>

      {/* Accessible full text for screen readers */}
      <span className="sr-only">{fullText}</span>

      {/* Animated visible text overlay */}
      <span aria-hidden="true" className="col-start-1 row-start-1">
        {visibleText}
        {shouldRenderCursor && (
          <span
            className={`ml-[1px] inline-block h-[1em] w-[2px] align-[-0.14em] bg-current ${
              blinkCursor ? 'animate-blink-cursor' : ''
            } ${cursorClassName}`}
          />
        )}
      </span>
    </Component>
  );
}

export default TypingAnimation;
