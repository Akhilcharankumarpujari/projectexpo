import { memo } from 'react';

/**
 * Magic UI-style AuroraText (zero extra dependencies).
 * Smoothly shifts an aurora gradient clipped inside the text glyphs.
 */
export const AuroraText = memo(function AuroraText({
  children,
  className = '',
  colors = ['#FF0080', '#7928CA', '#0070F3', '#38BDF8'],
  speed = 1,
}) {
  const gradientStyle = {
    backgroundImage: `linear-gradient(135deg, ${colors.join(', ')}, ${colors[0]})`,
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    animationDuration: `${6 / speed}s`,
  };

  return (
    <span className={`relative inline-block ${className}`}>
      <span className="sr-only">{children}</span>
      <span
        className="animate-aurora relative bg-[length:200%_auto] bg-clip-text text-transparent"
        style={gradientStyle}
        aria-hidden="true"
      >
        {children}
      </span>
    </span>
  );
});

export default AuroraText;
