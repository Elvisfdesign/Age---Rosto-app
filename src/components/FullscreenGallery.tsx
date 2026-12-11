import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { downloadDataUrl } from '../utils/imageProcessing';

export interface GalleryItem {
  id: string;
  title: string;
  subtitle: string;
  imageSrc: string;
  isAiGenerated: boolean;
}

interface FullscreenGalleryProps {
  items: GalleryItem[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
}

export function FullscreenGallery({
  items,
  activeIndex,
  onChangeIndex,
  onClose,
}: FullscreenGalleryProps) {
  const current = items[activeIndex];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && items.length > 1) {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
      if (e.key === 'ArrowRight' && items.length > 1) {
        onChangeIndex((activeIndex + 1) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, items.length, onChangeIndex, onClose]);

  if (!current) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Fullscreen view: ${current.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#0D0F0C]/95 text-[#F4F5EF] backdrop-blur-md"
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-4 sm:px-8">
        <div>
          <h2 className="font-display text-lg font-semibold">{current.title}</h2>
          <p className="text-xs text-[#A4ACA1]">
            {current.subtitle}
            {current.isAiGenerated ? ' · AI-generated visual interpretation' : ''}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              downloadDataUrl(
                current.imageSrc,
                `agelens-${current.title.toLowerCase().replace(/\s+/g, '-')}.jpg`
              )
            }
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 text-xs font-medium text-white hover:bg-white/20"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close fullscreen gallery"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main image stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 pb-6 sm:px-14">
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
            aria-label="Previous portrait"
            className="absolute left-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white hover:bg-black/80 sm:left-6"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <img
          src={current.imageSrc}
          alt={current.title}
          className="max-h-[78vh] max-w-full rounded-xl object-contain shadow-2xl"
        />

        {items.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
            aria-label="Next portrait"
            className="absolute right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white hover:bg-black/80 sm:right-6"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Thumbnails strip */}
      {items.length > 1 && (
        <div className="flex items-center justify-center gap-2.5 px-4 pb-6">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeIndex(idx)}
              className={`overflow-hidden rounded-lg border-2 transition-all ${
                idx === activeIndex
                  ? 'border-[#C5E86C] opacity-100 scale-105'
                  : 'border-transparent opacity-55 hover:opacity-90'
              }`}
              aria-label={`View ${item.title}`}
            >
              <img
                src={item.imageSrc}
                alt={item.title}
                className="h-14 w-11 object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
