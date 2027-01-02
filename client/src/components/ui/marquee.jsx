import { useEffect, useRef, useState } from 'react';

/**
 * Magic UI-style Marquee with seamless infinite loop + touch/mouse drag scrolling.
 * Zero extra dependencies. Lets users swipe horizontally on mobile while keeping
 * smooth vertical page scrolling (`touch-pan-y`).
 */
export function Marquee({
  children,
  reverse = false,
  pauseOnHover = false,
  paused = false,
  repeat = 4,
  duration = 28, // seconds to travel one copy of `children`
  className = '',
}) {
  const containerRef = useRef(null);
  const trackRef = useRef(null);
  const unitRef = useRef(null);

  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  });

  const stateRef = useRef({
    offset: 0, // px in [0, unitWidth)
    hovering: false,
    paused,
    dragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    axis: null, // 'x' | 'y' | null
    momentum: 0, // px/s
    unitWidth: 0,
  });

  useEffect(() => {
    stateRef.current.paused = paused;
  }, [paused]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return undefined;

    const measure = () => {
      const unitEl = unitRef.current;
      if (!unitEl) return;
      const styles = getComputedStyle(trackRef.current || unitEl);
      const gap = parseFloat(styles.columnGap || styles.gap) || 16;
      const w = unitEl.getBoundingClientRect().width + gap;
      if (w > 0) {
        stateRef.current.unitWidth = w;
        // Start reverse marquee cleanly inside [0, w)
        if (stateRef.current.offset === 0 && reverse) {
          stateRef.current.offset = w * 0.5;
        }
      }
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (unitRef.current) ro?.observe(unitRef.current);

    let rafId = 0;
    let inView = false;
    let lastNow = performance.now();

    const wrap = (val, width) => {
      if (width <= 0) return 0;
      const mod = val % width;
      return mod < 0 ? mod + width : mod;
    };

    const tick = (now) => {
      if (!inView) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      const s = stateRef.current;
      const w = s.unitWidth;

      if (w > 0) {
        if (!s.dragging) {
          if (Math.abs(s.momentum) > 2) {
            s.offset = wrap(s.offset - s.momentum * dt, w);
            s.momentum *= Math.pow(0.06, dt); // smooth friction decay
          } else {
            s.momentum = 0;
            if (!s.hovering && !s.paused) {
              const autoSpeed = w / Math.max(duration, 4); // px/s
              const dir = reverse ? -1 : 1;
              s.offset = wrap(s.offset + dir * autoSpeed * dt, w);
            }
          }
        }

        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${-s.offset}px, 0, 0)`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId && inView && !document.hidden) {
        lastNow = performance.now();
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
    document.addEventListener('visibilitychange', onVisibility);

    const hostEl = containerRef.current;
    const io =
      typeof IntersectionObserver !== 'undefined' && hostEl
        ? new IntersectionObserver(
            ([entry]) => {
              inView = entry.isIntersecting;
              if (inView) {
                measure();
                startLoop();
              } else {
                stopLoop();
              }
            },
            { rootMargin: '140px 0px' }
          )
        : null;

    if (io && hostEl) {
      io.observe(hostEl);
    } else {
      inView = true;
      startLoop();
    }

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', onVisibility);
      io?.disconnect();
      ro?.disconnect();
    };
  }, [duration, reverse, reducedMotion]);

  const handlePointerDown = (e) => {
    if (reducedMotion || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const s = stateRef.current;
    s.pointerId = e.pointerId;
    s.startX = e.clientX;
    s.startY = e.clientY;
    s.lastX = e.clientX;
    s.lastTime = performance.now();
    s.axis = null;
    s.momentum = 0;
    s.dragging = true;
  };

  const handlePointerMove = (e) => {
    const s = stateRef.current;
    if (!s.dragging || s.pointerId !== e.pointerId) return;

    const totalDx = e.clientX - s.startX;
    const totalDy = e.clientY - s.startY;

    if (!s.axis && (Math.abs(totalDx) > 5 || Math.abs(totalDy) > 5)) {
      s.axis = Math.abs(totalDx) >= Math.abs(totalDy) ? 'x' : 'y';
      if (s.axis === 'x') {
        containerRef.current?.setAttribute('data-lenis-prevent-touch', '');
        containerRef.current?.setPointerCapture?.(e.pointerId);
      } else {
        // Vertical scroll gesture — release immediately so the page scrolls naturally
        s.dragging = false;
        s.pointerId = null;
        return;
      }
    }

    if (s.axis === 'x' && s.unitWidth > 0) {
      const now = performance.now();
      const dx = e.clientX - s.lastX;
      const dt = Math.max((now - s.lastTime) / 1000, 0.008);

      const mod = (s.offset - dx) % s.unitWidth;
      s.offset = mod < 0 ? mod + s.unitWidth : mod;
      s.momentum = Math.max(-1400, Math.min(1400, dx / dt));
      s.lastX = e.clientX;
      s.lastTime = now;

      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${-s.offset}px, 0, 0)`;
      }
    }
  };

  const endDrag = (e) => {
    const s = stateRef.current;
    if (s.pointerId !== e.pointerId) return;
    containerRef.current?.removeAttribute('data-lenis-prevent-touch');
    if (containerRef.current?.hasPointerCapture?.(e.pointerId)) {
      containerRef.current.releasePointerCapture(e.pointerId);
    }
    s.dragging = false;
    s.pointerId = null;
    s.axis = null;
  };

  if (reducedMotion) {
    return (
      <div className={`flex overflow-x-auto p-1 [gap:var(--gap,1rem)] ${className}`}>
        <div className="flex shrink-0 flex-row [gap:var(--gap,1rem)]">{children}</div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseEnter={pauseOnHover ? () => { stateRef.current.hovering = true; } : undefined}
      onMouseLeave={pauseOnHover ? () => { stateRef.current.hovering = false; } : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      className={`flex cursor-grab select-none overflow-hidden p-1 touch-pan-y active:cursor-grabbing [--gap:1rem] ${className}`}
    >
      <div
        ref={trackRef}
        style={{ contain: 'layout style' }}
        className="flex w-max shrink-0 flex-row will-change-transform [gap:var(--gap)]"
      >
        {Array.from({ length: repeat }, (_, i) => (
          <div
            key={i}
            ref={i === 0 ? unitRef : undefined}
            aria-hidden={i > 0 ? 'true' : undefined}
            className="flex shrink-0 flex-row justify-around [gap:var(--gap)]"
          >
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}

export default Marquee;
