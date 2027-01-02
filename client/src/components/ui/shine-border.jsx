/**
 * GPU-composited ShineBorder (zero extra dependencies, zero main-thread repaints).
 * Animates ONLY `transform: rotate(...)` on a conic-gradient layer inside a static
 * border mask — looks identical to Magic UI ShineBorder while running at 60/120 FPS
 * on mobile & desktop without triggering gradient/mask re-rasterization per frame.
 */
export function ShineBorder({
  borderWidth = 2,
  duration = 8,
  shineColor = ['#A07CFE', '#FE8FB5', '#FFBE7B'],
  active = true,
  className = '',
  style = {},
}) {
  const colorList = Array.isArray(shineColor) ? shineColor : [shineColor];
  const gradientStops =
    colorList.length === 1
      ? `transparent 0deg, transparent 220deg, ${colorList[0]} 290deg, transparent 360deg`
      : `transparent 0deg, transparent 200deg, ${colorList.join(', ')}, transparent 360deg`;

  return (
    <div
      aria-hidden="true"
      style={{
        padding: `${borderWidth}px`,
        mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMaskComposite: 'xor',
        maskComposite: 'exclude',
        contain: 'strict',
        ...style,
      }}
      className={`pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[inherit] ${className}`}
    >
      <div
        style={{
          backgroundImage: `conic-gradient(from 0deg, ${gradientStops})`,
          animationDuration: `${duration}s`,
          animationPlayState: active ? 'running' : 'paused',
        }}
        className="animate-shine-border absolute left-1/2 top-1/2 aspect-square w-[160%] will-change-transform"
      />
    </div>
  );
}

export default ShineBorder;
