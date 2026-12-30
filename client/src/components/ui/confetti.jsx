import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';

const DEFAULT_COLORS = ['#F59E0B', '#FDE68A', '#7C3AED', '#EC4899', '#10B981', '#38BDF8', '#FFFFFF'];

/**
 * Magic UI-style Confetti canvas (zero extra dependencies).
 * Exposes `ref.current.fire(options)` and cleanly handles HiDPI + `prefers-reduced-motion`.
 */
export const Confetti = forwardRef(function Confetti(
  { className = '', colors = DEFAULT_COLORS, manualstart = false, ...rest },
  ref
) {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const rafRef = useRef(0);
  const activeRef = useRef(false);

  const runLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const alive = [];
    for (const p of particlesRef.current) {
      p.life += 1;
      if (p.life > p.maxLife || p.y > height + 24) continue;

      p.vy += p.gravity;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx + Math.sin(p.life * 0.12 + p.wobble) * 0.55;
      p.y += p.vy;
      p.rotation += p.rotationSpeed;

      const fade = p.life > p.maxLife * 0.65 ? 1 - (p.life - p.maxLife * 0.65) / (p.maxLife * 0.35) : 1;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fade));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.32, p.size, p.size * 0.64);
      }
      ctx.restore();
      alive.push(p);
    }

    particlesRef.current = alive;
    if (alive.length > 0) {
      rafRef.current = requestAnimationFrame(runLoop);
    } else {
      activeRef.current = false;
      ctx.clearRect(0, 0, width, height);
    }
  }, []);

  const fire = useCallback(
    (options = {}) => {
      if (typeof window === 'undefined') return;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(rect.width, 1);
      const h = Math.max(rect.height, 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      const count = options.particleCount ?? 70;
      const spreadDeg = options.spread ?? 72;
      const angleDeg = options.angle ?? 90; // 90 = straight up
      const originX = (options.origin?.x ?? 0.5) * w;
      const originY = (options.origin?.y ?? 0.55) * h;
      const startVelocity = options.startVelocity ?? 9.5;
      const palette = options.colors ?? colors;

      for (let i = 0; i < count; i += 1) {
        const randAngle = ((angleDeg + (Math.random() - 0.5) * spreadDeg) * Math.PI) / 180;
        const speed = startVelocity * (0.45 + Math.random() * 0.75);
        particlesRef.current.push({
          x: originX,
          y: originY,
          vx: Math.cos(randAngle) * speed,
          vy: -Math.sin(randAngle) * speed,
          size: 5 + Math.random() * 5,
          color: palette[Math.floor(Math.random() * palette.length)],
          shape: Math.random() > 0.35 ? 'rect' : 'circle',
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.25,
          wobble: Math.random() * Math.PI * 2,
          gravity: 0.22 + Math.random() * 0.08,
          drag: 0.985,
          life: 0,
          maxLife: 95 + Math.floor(Math.random() * 55),
        });
      }

      if (!activeRef.current) {
        activeRef.current = true;
        rafRef.current = requestAnimationFrame(runLoop);
      }
    },
    [colors, runLoop]
  );

  useImperativeHandle(ref, () => ({ fire }), [fire]);

  useEffect(() => {
    if (!manualstart) {
      const t1 = setTimeout(() => {
        fire({ particleCount: 55, spread: 80, angle: 65, origin: { x: 0.15, y: 0.65 }, startVelocity: 10 });
        fire({ particleCount: 55, spread: 80, angle: 115, origin: { x: 0.85, y: 0.65 }, startVelocity: 10 });
      }, 120);
      const t2 = setTimeout(() => {
        fire({ particleCount: 65, spread: 105, angle: 90, origin: { x: 0.5, y: 0.5 }, startVelocity: 9 });
      }, 360);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
    return undefined;
  }, [manualstart, fire]);

  useEffect(
    () => () => {
      cancelAnimationFrame(rafRef.current);
      activeRef.current = false;
    },
    []
  );

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
      {...rest}
    />
  );
});

export default Confetti;
