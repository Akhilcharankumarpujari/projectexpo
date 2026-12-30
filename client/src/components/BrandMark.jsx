import { Settings } from 'lucide-react';
import { TextAnimate } from './ui/text-animate';

/**
 * Event title with a subtle slowly rotating gear replacing the "O" in PROJECT.
 * Hero variant plays Magic UI-style `TextAnimate` (`blurIn` by whole text)
 * right after the typing subtitle finishes.
 */
export function ExpoTitle({
  size = 'hero',
  className = '',
  delay = 1480,
  duration = 700,
  skipAnimation = false,
}) {
  if (size === 'compact') {
    return (
      <span
        className={`inline-flex items-center gap-1 font-extrabold tracking-tight text-navy ${className}`}
      >
        <span>MEGA PR</span>
        <Settings
          aria-hidden="true"
          className="inline-block h-[0.92em] w-[0.92em] -mx-[0.06em] text-gold animate-spin-slow"
          strokeWidth={2.4}
        />
        <span className="sr-only">O</span>
        <span>JECT EXPO</span>
        <span className="ml-0.5 rounded bg-gold-soft px-1.5 py-0.5 text-[0.72em] font-extrabold text-gold-dark ring-1 ring-gold-border/70">
          2.0
        </span>
      </span>
    );
  }

  const heroClassName = `text-balance text-center text-4xl font-extrabold leading-[1.08] tracking-tight text-navy sm:text-5xl md:text-6xl lg:text-7xl ${className}`;
  const titleContent = (
    <>
      <span className="block sm:inline">MEGA </span>
      <span className="inline-flex items-center justify-center whitespace-nowrap">
        <span>PR</span>
        <Settings
          aria-hidden="true"
          className="inline-block h-[0.82em] w-[0.82em] mx-[0.02em] -translate-y-[0.03em] text-navy animate-spin-slow"
          strokeWidth={2.4}
        />
        <span className="sr-only">O</span>
        <span>JECT</span>
      </span>
      <span className="block sm:inline">
        {' '}
        EXPO{' '}
        <span className="ml-1 inline-flex -rotate-3 items-center rounded-2xl border-2 border-[#7C3AED] bg-white px-3 py-0.5 align-middle text-[0.72em] font-extrabold text-[#6D28D9] shadow-sm sm:px-4">
          2.0
        </span>
      </span>
    </>
  );

  if (skipAnimation) {
    return <h1 className={heroClassName}>{titleContent}</h1>;
  }

  return (
    <TextAnimate
      as="h1"
      animation="blurIn"
      by="text"
      once
      delay={delay}
      duration={duration}
      className={heroClassName}
    >
      {titleContent}
    </TextAnimate>
  );
}
