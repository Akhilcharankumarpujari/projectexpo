/**
 * Ultra-fast ShineBorder with ZERO CSS mask-composite offscreen buffers.
 * Uses a spinning conic-gradient behind an inset rounded surface cover so the
 * effect runs 100% on the GPU compositor at 60/120 FPS on mobile & desktop.
 */
export function ShineBorder({
  borderWidth = 2,
  duration = 8,
  delay = 0,
  shineColor = ['#A07CFE', '#FE8FB5', '#FFBE7B'],
  innerClassName = 'bg-white',
  active = true,
  className = '',
}) {
  const colorList = Array.isArray(shineColor) ? shineColor : [shineColor];
  const gradientStops =
    colorList.length === 1
      ? `transparent 0deg, transparent 220deg, ${colorList[0]} 290deg, transparent 360deg`
      : `transparent 0deg, transparent 200deg, ${colorList.join(', ')}, transparent 360deg`;

  return (
    <div
      aria-hidden="true"
      style={{ contain: 'strict' }}
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit] ${className}`}
    >
      <div
        style={{
          backgroundImage: `conic-gradient(from 0deg, ${gradientStops})`,
          animationDuration: `${duration}s`,
          animationDelay: `${delay}s`,
          animationPlayState: active ? 'running' : 'paused',
        }}
        className="animate-shine-border absolute left-1/2 top-1/2 aspect-square w-[160%] will-change-transform"
      />
      <div
        style={{ inset: `${borderWidth}px` }}
        className={`absolute rounded-[inherit] transition-colors duration-300 ${innerClassName}`}
      />
    </div>
  );
}

export default ShineBorder;
