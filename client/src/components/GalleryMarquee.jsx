import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Expand } from 'lucide-react';
import { EXPO_PHOTOS } from '../data/expoPhotos';
import { Marquee } from './ui/marquee';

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
          width="340"
          height="212"
          loading="lazy"
          decoding="async"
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
  const [activeIndex, setActiveIndex] = useState(null);

  const isPaused = activeIndex !== null;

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
      <div className="mb-3 text-center sm:mb-4">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">
          Hover or tap any track to pause
        </p>
      </div>

      {/* Seamless touch-draggable marquee matching Explore Domains */}
      <div className="marquee-mask relative -mx-4 overflow-hidden py-2 sm:mx-0">
        <Marquee
          pauseOnHover
          paused={isPaused}
          repeat={2}
          duration={34}
          className="[--gap:1.25rem]"
        >
          {EXPO_PHOTOS.map((photo, idx) => (
            <PhotoCard
              key={photo.id}
              photo={photo}
              onClick={() => openLightbox(idx)}
            />
          ))}
        </Marquee>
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
              <X className="h-[18px] w-[18px]" />
            </button>

            <div className="relative aspect-[16/10] w-full bg-navy">
              <img
                src={activePhoto.src}
                alt={activePhoto.title}
                decoding="async"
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
