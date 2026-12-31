/**
 * Magic UI-style RetroGrid (zero extra dependencies).
 * GPU-composited 3D perspective scrolling grid with seamless cell-aligned loop
 * and full-opacity top/bottom fade mask to prevent horizon aliasing/flicker.
 */
export function RetroGrid({
  className = '',
  angle = 65,
  cellSize = 56,
  opacity = 0.55,
  lightLineColor = 'rgba(11, 34, 83, 0.27)',
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 size-full overflow-hidden ${className}`}
      style={{
        perspective: '320px',
        perspectiveOrigin: '50% 18%',
        '--cell-size': `${cellSize}px`,
      }}
    >
      {/* Rotated Grid (starts around the PROJECT headline) */}
      <div
        className="absolute inset-x-0 top-[24%] bottom-0"
        style={{
          opacity,
          transform: `rotateX(${angle}deg)`,
          transformOrigin: '50% 0%',
          backfaceVisibility: 'hidden',
        }}
      >
        <div
          className="animate-grid absolute inset-x-0 -top-[200%]"
          style={{
            height: `${cellSize * 48}px`,
            width: '400vw',
            marginLeft: '-150%',
            backgroundRepeat: 'repeat',
            backgroundSize: `${cellSize}px ${cellSize}px`,
            backgroundImage: `linear-gradient(to right, ${lightLineColor} 1px, transparent 1px), linear-gradient(to bottom, ${lightLineColor} 1px, transparent 1px)`,
            backfaceVisibility: 'hidden',
          }}
        />
      </div>

      {/* Solid-white top horizon & bottom fades (outside opacity wrapper to kill shimmer) */}
      <div className="pointer-events-none absolute inset-x-0 top-[24%] h-20 bg-gradient-to-b from-white via-white/75 to-transparent sm:h-24" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white via-white/55 to-transparent" />
    </div>
  );
}

export default RetroGrid;
