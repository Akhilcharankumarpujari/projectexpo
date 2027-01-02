import { useEffect, useRef } from 'react';

/**
 * Magic UI-style RetroGrid rendered on a lightweight 2D <canvas>.
 * - Caches static vertical perspective lines on an offscreen canvas (drawn only on resize).
 * - Caps DPR at 1 on mobile (4x fewer pixels) and throttles to ~30 FPS on small screens.
 * - Cancels rAF completely when offscreen or tab is hidden (0% idle CPU/GPU).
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
    let isMobile = false;

    const verticalCache = document.createElement('canvas');
    const vCtx = verticalCache.getContext('2d');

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

    const drawVerticalCache = (dpr) => {
      if (!vCtx || width <= 0 || height <= 0) return;
      verticalCache.width = canvas.width;
      verticalCache.height = canvas.height;
      vCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      vCtx.clearRect(0, 0, width, height);

      const horizonY = height * topOffset;
      if (height - horizonY <= 10) return;

      const centerX = width * 0.5;
      const cols = Math.max(9, Math.min(22, Math.round(width / 95)));
      const bottomSpread = width * 1.45;
      const startX = centerX - bottomSpread * 0.5;
      const stepX = bottomSpread / cols;

      const vGrad = vCtx.createLinearGradient(0, horizonY, 0, height);
      vGrad.addColorStop(0, `rgba(${base.r}, ${base.g}, ${base.b}, 0)`);
      vGrad.addColorStop(0.24, `rgba(${base.r}, ${base.g}, ${base.b}, ${(effectiveAlpha * 0.85).toFixed(3)})`);
      vGrad.addColorStop(0.82, `rgba(${base.r}, ${base.g}, ${base.b}, ${effectiveAlpha.toFixed(3)})`);
      vGrad.addColorStop(1, `rgba(${base.r}, ${base.g}, ${base.b}, ${(effectiveAlpha * 0.28).toFixed(3)})`);

      vCtx.lineWidth = 1;
      vCtx.strokeStyle = vGrad;
      vCtx.beginPath();
      for (let i = 0; i <= cols; i += 1) {
        const bx = startX + i * stepX;
        const tx = centerX + (bx - centerX) * 0.14;
        vCtx.moveTo(tx, horizonY);
        vCtx.lineTo(bx, height);
      }
      vCtx.stroke();
    };

    const draw = () => {
      if (width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(verticalCache, 0, 0, width, height);

      const horizonY = height * topOffset;
      const spanY = height - horizonY;
      if (spanY <= 10) return;

      const rows = isMobile ? 10 : 14;
      ctx.lineWidth = 1;
      for (let i = 0; i < rows; i += 1) {
        const u = (i + phase) / rows;
        const depth = u * u * u * 0.55 + u * u * 0.45;
        const y = horizonY + spanY * depth;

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
      isMobile = window.innerWidth < 768;
      // DPR 1 on phones (crisp 1px lines, 4x fewer pixels); cap 1.5 on desktop
      const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawVerticalCache(dpr);
      draw();
    };

    const tick = (now) => {
      if (!inView || document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.06, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      phase = (phase + dt * speed) % 1;
      draw();
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!prefersReduced && !rafId && inView && !document.hidden) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) startLoop();
        else stopLoop();
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);
    document.addEventListener('visibilitychange', onVisibility);

    startLoop();

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', onVisibility);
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
