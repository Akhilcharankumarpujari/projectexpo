/**
 * Magic UI-style ShineBorder (zero extra dependencies).
 * Renders an animated gradient border overlay inside a `relative overflow-hidden` card.
 */
export function ShineBorder({
  borderWidth = 2,
  duration = 8,
  shineColor = ['#A07CFE', '#FE8FB5', '#FFBE7B'],
  className = '',
  style = {},
}) {
  const colors = Array.isArray(shineColor) ? shineColor.join(',') : shineColor;

  return (
    <div
      aria-hidden="true"
      style={{
        '--border-width': `${borderWidth}px`,
        '--shine-duration': `${duration}s`,
        backgroundImage: `radial-gradient(transparent, transparent, ${colors}, transparent, transparent)`,
        backgroundSize: '300% 300%',
        mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMaskComposite: 'xor',
        maskComposite: 'exclude',
        padding: 'var(--border-width)',
        ...style,
      }}
      className={`animate-shine-border pointer-events-none absolute inset-0 z-10 size-full rounded-[inherit] will-change-[background-position] ${className}`}
    />
  );
}

export default ShineBorder;
