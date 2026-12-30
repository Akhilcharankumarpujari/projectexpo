import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X, Expand } from 'lucide-react';
import { EXPO_PHOTOS } from '../data/expoPhotos';

function PhotoCard({ photo, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative w-[268px] shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-navy/30 hover:shadow-card-hover sm:w-[340px]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-navy">
        <img
          src={photo.src}
          alt={photo.title}
          loading="eager"
          draggable="false"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-navy opacity-0 shadow-sm backdrop-blur transition-opacity duration-200 group-hover:opacity-100">
          <Expand className="h-3.5 w-3.5" />
        </span>
      </div>
      <div className="p-4">
        <span className="inline-block rounded-full bg-navy-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy">
          {photo.tag}
        </span>
        <h3 className="mt-2 text-sm font-bold text-slate-900">{photo.title}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-slate-500">{photo.caption}</p>
      </div>
    </button>
  );
}

export function GalleryMarquee() {
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(null);

  const isPaused = userPaused || hoverPaused || activeIndex !== null;

  const openLightbox = (index) => setActiveIndex(index);
  const closeLightbox = useCallback(() => setActiveIndex(null), []);

  const showPrev = useCallback(() => {
    setActiveIndex((prev) =>
      prev === null ? null : (prev - 1 + EXPO_PHOTOS.length) % EXPO_PHOTOS.length
    );
  }, []);

  const showNext = useCallback(() => {
    setActiveIndex((prev) => (prev === null ? null : (prev + 1) % EXPO_PHOTOS.length));
  }, []);

  useEffect(() => {
    if (activeIndex === null) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeLightbox();
      if (event.key === 'ArrowLeft') showPrev();
      if (event.key === 'ArrowRight') showNext();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, closeLightbox, showPrev, showNext]);

  const activePhoto = activeIndex !== null ? EXPO_PHOTOS[activeIndex] : null;

  return (
    <div>
      <div className="mb-4 flex flex-col items-center gap-3 text-center sm:mb-6 sm:flex-row sm:justify-between sm:text-left">
        <p className="text-sm text-slate-500">
          Hover or tap any photo to pause • Click to open full gallery view
        </p>
        <button
          type="button"
          onClick={() => setUserPaused((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-navy shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-navy/30 hover:bg-slate-50"
          aria-pressed={userPaused}
        >
          {userPaused ? (
            <>
              <Play className="h-3.5 w-3.5 fill-navy" />
              Play Gallery
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5 fill-navy" />
              Pause Gallery
            </>
          )}
        </button>
      </div>

      {/* Seamless left-to-right marquee with edge fade masks */}
      <div
        className="marquee-mask relative overflow-hidden py-3"
        onMouseEnter={() => setHoverPaused(true)}
        onMouseLeave={() => setHoverPaused(false)}
        onTouchStart={() => setHoverPaused(true)}
        onTouchEnd={() => setHoverPaused(false)}
        onTouchCancel={() => setHoverPaused(false)}
      >
        <div
          className="expo-marquee-track"
          style={{
            animationPlayState: isPaused ? 'paused' : 'running',
          }}
        >
          {/* Set A */}
          <div className="flex shrink-0 items-stretch gap-5 pr-5">
            {EXPO_PHOTOS.map((photo, idx) => (
              <PhotoCard
                key={`set-a-${photo.id}`}
                photo={photo}
                onClick={() => openLightbox(idx)}
              />
            ))}
          </div>

          {/* Set B (exact duplicate for zero-jump -50% -> 0% LTR loop) */}
          <div className="flex shrink-0 items-stretch gap-5 pr-5" aria-hidden="true">
            {EXPO_PHOTOS.map((photo, idx) => (
              <PhotoCard
                key={`set-b-${photo.id}`}
                photo={photo}
                onClick={() => openLightbox(idx)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Keyboard-accessible Lightbox Modal */}
      {activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/90 p-4 backdrop-blur-sm"
          onClick={closeLightbox}
        >
          <div
            className="animate-pop-bounce relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeLightbox}
              aria-label="Close lightbox"
              className="absolute right-3 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-navy/85 text-white transition-colors hover:bg-navy"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <div className="relative aspect-[16/10] w-full bg-navy">
              <img
                src={activePhoto.src}
                alt={activePhoto.title}
                className="h-full w-full object-contain"
              />

              <button
                type="button"
                onClick={showPrev}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-navy shadow-md transition-all hover:scale-105 hover:bg-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={showNext}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-navy shadow-md transition-all hover:scale-105 hover:bg-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col justify-between gap-2 bg-white px-5 py-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-dark">
                    {activePhoto.tag}
                  </span>
                  <span className="text-xs font-medium text-slate-400">
                    {activeIndex + 1} / {EXPO_PHOTOS.length}
                  </span>
                </div>
                <h3 className="mt-1 text-base font-bold text-navy">{activePhoto.title}</h3>
                <p className="text-sm text-slate-600">{activePhoto.caption}</p>
              </div>
              <p className="hidden shrink-0 text-[11px] font-medium text-slate-400 sm:block">
                Use ← → keys • Esc to close
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
