import { useEffect, useRef } from 'react';

/**
 * Magic UI-style RetroGrid rendered on a lightweight 2D <canvas>.
 * Avoids huge CSS 3D-rotated textures that flicker/drop tiles in Firefox/Zen
 * at full screen or fractional zoom levels. Automatically pauses offscreen
 * and respects prefers-reduced-motion.
 */
export function RetroGrid({
  className = '',
  opacity = 0.55,
  lightLineColor = 'rgba(11, 34, 83, 0.27)',
  speed = 0.42,
  topOffset = 0.24,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let inView = true;
    let lastTime = performance.now();
    let phase = 0;
    let width = 0;
    let height = 0;

    // Parse rgba/rgb color so we can modulate alpha per horizontal line smoothly
    const parseBaseColor = (color) => {
      const m = color.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/);
      if (m) {
        return {
          r: Number(m[1]),
          g: Number(m[2]),
          b: Number(m[3]),
          a: m[4] !== undefined ? Number(m[4]) : 1,
        };
      }
      return { r: 11, g: 34, b: 83, a: 0.27 };
    };

    const base = parseBaseColor(lightLineColor);
    const effectiveAlpha = Math.min(1, Math.max(0, base.a * opacity));

    const draw = () => {
      if (width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);

      const horizonY = height * topOffset;
      const spanY = height - horizonY;
      if (spanY <= 10) return;

      const centerX = width * 0.5;
      // Number of vertical grid lanes across bottom width (balanced for mobile & desktop)
      const cols = Math.max(10, Math.min(24, Math.round(width / 90)));
      const bottomSpread = width * 1.45; // extend past left/right edges slightly
      const startX = centerX - bottomSpread * 0.5;
      const stepX = bottomSpread / cols;

      // Vertical perspective gradient (0 at horizon -> effectiveAlpha -> softer at bottom)
      const vGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      vGrad.addColorStop(0, `rgba(${base.r}, ${base.g}, ${base.b}, 0)`);
      vGrad.addColorStop(0.24, `rgba(${base.r}, ${base.g}, ${base.b}, ${(effectiveAlpha * 0.85).toFixed(3)})`);
      vGrad.addColorStop(0.82, `rgba(${base.r}, ${base.g}, ${base.b}, ${effectiveAlpha.toFixed(3)})`);
      vGrad.addColorStop(1, `rgba(${base.r}, ${base.g}, ${base.b}, ${(effectiveAlpha * 0.28).toFixed(3)})`);

      ctx.lineWidth = 1;
      ctx.strokeStyle = vGrad;
      ctx.beginPath();
      for (let i = 0; i <= cols; i += 1) {
        const bx = startX + i * stepX;
        // Converge toward vanishing point slightly above horizon for natural perspective
        const tx = centerX + (bx - centerX) * 0.14;
        ctx.moveTo(tx, horizonY);
        ctx.lineTo(bx, height);
      }
      ctx.stroke();

      // Horizontal scrolling lines with quadratic depth spacing
      const rows = 14;
      for (let i = 0; i < rows; i += 1) {
        // u goes from 0 (horizon) -> 1 (bottom) smoothly
        const u = (i + phase) / rows;
        const depth = u * u * u * 0.55 + u * u * 0.45;
        const y = horizonY + spanY * depth;

        // Smooth fade-in near horizon and subtle fade near bottom edge
        const topFade = Math.min(1, u / 0.28);
        const botFade = u > 0.88 ? Math.max(0.25, 1 - (u - 0.88) / 0.12) : 1;
        const alpha = effectiveAlpha * topFade * botFade;
        if (alpha <= 0.008) continue;

        ctx.strokeStyle = `rgba(${base.r}, ${base.g}, ${base.b}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(width, Math.round(y) + 0.5);
        ctx.stroke();
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      if (inView && !document.hidden) {
        phase = (phase + dt * speed) % 1;
        draw();
      }
      rafId = requestAnimationFrame(tick);
    };

    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    if (!prefersReduced) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, [opacity, lightLineColor, speed, topOffset]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 size-full ${className}`}
    />
  );
}

export default RetroGrid;
