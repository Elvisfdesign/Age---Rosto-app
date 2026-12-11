import { useCallback, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

interface CompareSliderProps {
  leftImage: string;
  rightImage: string;
  leftLabel: string;
  rightLabel: string;
  leftAlt: string;
  rightAlt: string;
  aspectClass?: string;
}

export function CompareSlider({
  leftImage,
  rightImage,
  leftLabel,
  rightLabel,
  leftAlt,
  rightAlt,
  aspectClass = 'aspect-[3/4]',
}: CompareSliderProps) {
  const [position, setPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(96, Math.max(4, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) {
      draggingRef.current = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPosition((p) => Math.max(4, p - 4));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPosition((p) => Math.min(96, p + 4));
    }
  };

  return (
    <div
      ref={containerRef}
      role="slider"
      tabIndex={0}
      aria-label={`Compare ${leftLabel} and ${rightLabel}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(position)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={`relative w-full ${aspectClass} select-none overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-[var(--shadow-soft)] touch-none cursor-ew-resize`}
    >
      {/* Right image (underlying base layer) */}
      <img
        src={rightImage}
        alt={rightAlt}
        referrerPolicy="no-referrer"
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Left image (clipped overlay layer) */}
      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <img
          src={leftImage}
          alt={leftAlt}
          referrerPolicy="no-referrer"
          draggable={false}
          className="h-full w-full object-cover"
        />
      </div>

      {/* Measured contrast scrim at bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
      />

      {/* Corner labels */}
      <div className="pointer-events-none absolute bottom-4 left-4 text-xs font-medium tracking-wide text-white">
        {leftLabel}
      </div>
      <div className="pointer-events-none absolute bottom-4 right-4 text-xs font-medium tracking-wide text-white">
        {rightLabel}
      </div>

      {/* Divider line & handle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 w-px bg-white/85 shadow-sm"
        style={{ left: `${position}%` }}
      >
        <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-[#191B19]/80 text-white backdrop-blur-sm shadow-md">
          <MoveHorizontal className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
}
