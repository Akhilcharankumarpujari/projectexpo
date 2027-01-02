import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Silky desktop & mobile smooth scrolling via Lenis.
 * Respects `prefers-reduced-motion`, pauses in hidden tabs, avoids CSS `scroll-smooth`
 * conflicts, and smoothly intercepts `#anchor` links.
 */
export function useLenis() {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const html = document.documentElement;
    const hadScrollSmooth = html.classList.contains('scroll-smooth');
    if (hadScrollSmooth) html.classList.remove('scroll-smooth');

    const lenis = new Lenis({
      lerp: 0.075,
      smoothWheel: true,
      // Keep native hardware-composited touch scrolling on mobile (avoids main-thread lag)
      syncTouch: false,
      wheelMultiplier: 0.95,
    });

    let rafId = 0;

    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };

    const start = () => {
      if (!rafId && !document.hidden) {
        rafId = requestAnimationFrame(raf);
      }
    };

    const stop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    // Pause Lenis while a modal locks body scroll (e.g. gallery lightbox)
    const bodyObserver = new MutationObserver(() => {
      if (document.body.style.overflow === 'hidden') {
        lenis.stop();
      } else {
        lenis.start();
      }
    });
    bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['style'] });

    // Smoothly glide internal `#section` anchor links with sticky-navbar offset
    const onAnchorClick = (e) => {
      const anchor = e.target?.closest?.('a[href^="#"], a[href^="/#"]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href) return;
      const hash = href.startsWith('/#') ? href.slice(1) : href;
      if (!hash.startsWith('#')) return;

      if (hash === '#top') {
        e.preventDefault();
        lenis.scrollTo(0, { duration: 1.0 });
        return;
      }

      const target = document.querySelector(hash);
      if (target) {
        e.preventDefault();
        lenis.scrollTo(target, { offset: -76, duration: 1.05 });
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('click', onAnchorClick);
    start();

    return () => {
      stop();
      bodyObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('click', onAnchorClick);
      lenis.destroy();
      if (hadScrollSmooth) html.classList.add('scroll-smooth');
    };
  }, []);
}
