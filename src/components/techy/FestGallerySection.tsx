import React, { useMemo, useRef, useState } from 'react';
import { Camera, Maximize2, X } from 'lucide-react';
import type { GalleryPhotoRecord } from '../../services/api';
import { useDialogA11y } from '../../hooks/useDialogA11y';

interface FestGallerySectionProps {
  photos: GalleryPhotoRecord[];
}

export const FestGallerySection: React.FC<FestGallerySectionProps> = ({ photos }) => {
  const categories = useMemo(() => {
    const unique = new Set<string>(['All']);
    for (const p of photos) {
      if (p.category.trim()) unique.add(p.category.trim());
    }
    return Array.from(unique);
  }, [photos]);

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhotoRecord | null>(null);
  const lightboxRef = useRef<HTMLDivElement | null>(null);
  useDialogA11y(Boolean(selectedPhoto), lightboxRef, () => setSelectedPhoto(null));

  if (photos.length === 0) return null;

  const visiblePhotos =
    activeCategory === 'All'
      ? photos
      : photos.filter((p) => p.category === activeCategory);

  const resolveImageSrc = (rawUrl: string): string => {
    if (rawUrl.startsWith('./')) {
      return `${import.meta.env.BASE_URL}${rawUrl.slice(2)}`;
    }
    return rawUrl;
  };

  return (
    <section id="gallery" className="scroll-mt-28 py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-fuchsia-500/10 border border-fuchsia-400/30 text-fuchsia-300 text-xs font-mono font-bold uppercase tracking-wider">
            <Camera className="w-3.5 h-3.5" />
            <span>Campus Moments &amp; Arena Highlights</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black font-display text-white">
            Fest <span className="text-gradient-techverse">Photo Gallery</span>
          </h2>
          <p className="text-sm text-slate-400 max-w-2xl">
            Snapshots from GEC Sheikhpura hackathons, robotics arena calibration trials, FPV drone flights, and esports crowd finals.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-mono font-bold border transition-all ${
                activeCategory === cat
                  ? 'bg-fuchsia-500/20 border-fuchsia-400/60 text-white'
                  : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {visiblePhotos.map((photo) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setSelectedPhoto(photo)}
            className="holo-card glass-card group relative text-left rounded-3xl overflow-hidden bg-gradient-to-b from-[#11081c]/90 via-[#090611]/95 to-[#05030a]/95 border border-white/10 hover:border-fuchsia-400/55 transition-all shadow-2xl"
          >
            <div className="relative h-56 overflow-hidden">
              <img
                src={resolveImageSrc(photo.imageUrl)}
                alt={photo.title}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = `${import.meta.env.BASE_URL}gecs-campus.jpg`;
                }}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#09080f] via-[#09080f]/35 to-transparent" />
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/75 border border-white/15 text-[10px] font-mono font-bold uppercase text-fuchsia-300">
                {photo.category}
              </span>
              <span className="absolute top-3 right-3 p-2 rounded-full bg-black/65 border border-white/15 text-slate-200 opacity-85 group-hover:opacity-100">
                <Maximize2 className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="p-5 space-y-1.5">
              <h3 className="text-base font-black font-display text-white group-hover:text-fuchsia-300 transition-colors">
                {photo.title}
              </h3>
              <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{photo.caption}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-lightbox-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            ref={lightboxRef}
            tabIndex={-1}
            className="max-w-4xl w-full rounded-3xl overflow-hidden bg-[#0b0b11] border border-fuchsia-500/40 shadow-2xl focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative max-h-[70vh] overflow-hidden bg-black">
              <img
                src={resolveImageSrc(selectedPhoto.imageUrl)}
                alt={selectedPhoto.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = `${import.meta.env.BASE_URL}gecs-campus.jpg`;
                }}
                className="w-full max-h-[70vh] object-contain mx-auto"
              />
              <button
                type="button"
                onClick={() => setSelectedPhoto(null)}
                aria-label="Close photo preview"
                className="absolute top-3.5 right-3.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-black/80 border border-white/25 text-white hover:border-fuchsia-400 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
              <div>
                <span className="text-[10px] font-mono uppercase text-fuchsia-300 font-bold">
                  {selectedPhoto.category}
                </span>
                <h4 id="gallery-lightbox-title" className="text-lg font-black font-display text-white">
                  {selectedPhoto.title}
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">{selectedPhoto.caption}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
