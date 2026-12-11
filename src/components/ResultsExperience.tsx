import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Maximize2,
  RefreshCw,
  RotateCcw,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AgeAnalysisResult,
  GeneratedPortrait,
  PortraitSlotState,
} from '../types/agelens';
import { downloadDataUrl } from '../utils/imageProcessing';
import { CompareSlider } from './CompareSlider';
import { FullscreenGallery, type GalleryItem } from './FullscreenGallery';
import { ShareCardModal, type ShareablePortrait } from './ShareCardModal';

interface ResultsExperienceProps {
  originalImageDataUrl: string;
  analysis: AgeAnalysisResult;
  youngerSlot: PortraitSlotState;
  olderSlot: PortraitSlotState;
  journeyPortraits: Record<number, PortraitSlotState>;
  onRetryPortrait: (kind: 'younger' | 'older') => void;
  onCancelPortrait: (kind: 'younger' | 'older') => void;
  onGenerateTargetAge: (targetAge: number) => void;
  onCancelTargetAge: (targetAge: number) => void;
  onDeleteAllPhotos: () => Promise<void>;
  onStartOver: () => void;
}

const TIMELINE_MILESTONES = [18, 25, 35, 45, 55, 65, 75, 85];

export function ResultsExperience({
  originalImageDataUrl,
  analysis,
  youngerSlot,
  olderSlot,
  journeyPortraits,
  onRetryPortrait,
  onCancelPortrait,
  onGenerateTargetAge,
  onCancelTargetAge,
  onDeleteAllPhotos,
  onStartOver,
}: ResultsExperienceProps) {
  const estimatedAge = analysis.estimatedAge ?? 32;

  // Animated age reveal (respecting reduced motion)
  const [displayedAge, setDisplayedAge] = useState<number>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return estimatedAge;
    }
    return Math.max(10, estimatedAge - 14);
  });

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplayedAge(estimatedAge);
      return;
    }
    const start = Math.max(10, estimatedAge - 14);
    const duration = 700;
    const t0 = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayedAge(Math.round(start + (estimatedAge - start) * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [estimatedAge]);

  // Optional actual age comparison (ephemeral state only)
  const [actualAgeInput, setActualAgeInput] = useState('');
  const parsedActualAge = useMemo(() => {
    const n = Number(actualAgeInput);
    if (!actualAgeInput.trim() || !Number.isInteger(n) || n < 5 || n > 110) return null;
    return n;
  }, [actualAgeInput]);

  // Mobile carousel index for Through the Years
  const [mobileSlideIdx, setMobileSlideIdx] = useState(1);
  const touchStartXRef = useRef<number | null>(null);

  // Interactive Age Journey state (slider updates target age without auto-generating)
  const [selectedTargetAge, setSelectedTargetAge] = useState<number>(() => {
    const suggested = estimatedAge >= 55 ? 25 : 65;
    return suggested;
  });

  // Comparison selector
  const [compareLeftKey, setCompareLeftKey] = useState<string>('today');
  const [compareRightKey, setCompareRightKey] = useState<string>('older');

  // Lightbox & Share modal
  const [galleryIdx, setGalleryIdx] = useState<number | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Collect all ready images for fullscreen gallery & comparison dropdowns
  const readyPortraitsList = useMemo(() => {
    const list: Array<{
      key: string;
      title: string;
      ageLabel: string;
      imageSrc: string;
      isAiGenerated: boolean;
    }> = [];

    if (youngerSlot.portrait) {
      list.push({
        key: 'younger',
        title: 'Younger You',
        ageLabel: `Around age ${youngerSlot.targetAge}`,
        imageSrc: youngerSlot.portrait.imageDataUrl,
        isAiGenerated: true,
      });
    }

    list.push({
      key: 'today',
      title: 'You Today',
      ageLabel: `Apparent age ${estimatedAge}`,
      imageSrc: originalImageDataUrl,
      isAiGenerated: false,
    });

    if (olderSlot.portrait) {
      list.push({
        key: 'older',
        title: 'Future You',
        ageLabel: `Around age ${olderSlot.targetAge}`,
        imageSrc: olderSlot.portrait.imageDataUrl,
        isAiGenerated: true,
      });
    }

    Object.entries(journeyPortraits)
      .sort(([a], [b]) => Number(a) - Number(b))
      .forEach(([ageStr, slot]) => {
        if (slot.portrait) {
          list.push({
            key: `age-${ageStr}`,
            title: `Age ${ageStr}`,
            ageLabel: `Target age ${ageStr} years`,
            imageSrc: slot.portrait.imageDataUrl,
            isAiGenerated: true,
          });
        }
      });

    return list;
  }, [youngerSlot, olderSlot, journeyPortraits, originalImageDataUrl, estimatedAge]);

  // Keep comparison keys pointing to valid available items
  useEffect(() => {
    if (!readyPortraitsList.some((p) => p.key === compareLeftKey)) {
      setCompareLeftKey('today');
    }
    if (!readyPortraitsList.some((p) => p.key === compareRightKey)) {
      const alt = readyPortraitsList.find((p) => p.key !== 'today');
      setCompareRightKey(alt ? alt.key : 'today');
    }
  }, [readyPortraitsList, compareLeftKey, compareRightKey]);

  const galleryItems: GalleryItem[] = readyPortraitsList.map((p) => ({
    id: p.key,
    title: p.title,
    subtitle: p.ageLabel,
    imageSrc: p.imageSrc,
    isAiGenerated: p.isAiGenerated,
  }));

  const shareablePortraits: ShareablePortrait[] = [
    ...(youngerSlot.portrait
      ? [
          {
            key: 'younger' as const,
            title: 'Younger You',
            ageLabel: `Age ${youngerSlot.targetAge}`,
            imageSrc: youngerSlot.portrait.imageDataUrl,
          },
        ]
      : []),
    {
      key: 'today',
      title: 'You Today',
      ageLabel: `Est. ${estimatedAge}`,
      imageSrc: originalImageDataUrl,
    },
    ...(olderSlot.portrait
      ? [
          {
            key: 'older' as const,
            title: 'Future You',
            ageLabel: `Age ${olderSlot.targetAge}`,
            imageSrc: olderSlot.portrait.imageDataUrl,
          },
        ]
      : []),
  ];

  const openFullscreenForKey = (key: string) => {
    const idx = galleryItems.findIndex((i) => i.id === key);
    if (idx !== -1) setGalleryIdx(idx);
  };

  const renderTransformedSlot = (
    title: string,
    keyId: 'younger' | 'older',
    slot: PortraitSlotState
  ) => {
    return (
      <div className="flex flex-col">
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-[var(--shadow-card)]">
          {slot.status === 'completed' && slot.portrait ? (
            <>
              <img
                src={slot.portrait.imageDataUrl}
                alt={`${title} portrait around age ${slot.targetAge}`}
                className="h-full w-full object-cover"
              />
              <div className="absolute right-3 top-3 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openFullscreenForKey(keyId)}
                  aria-label={`Expand ${title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-black/55 text-white backdrop-blur-sm hover:bg-black/75"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadDataUrl(
                      slot.portrait!.imageDataUrl,
                      `agelens-${keyId}-${slot.targetAge}.jpg`
                    )
                  }
                  aria-label={`Download ${title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-black/55 text-white backdrop-blur-sm hover:bg-black/75"
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : slot.status === 'processing' || slot.status === 'queued' ? (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
              <Loader2
                className="h-7 w-7 animate-spin text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <p className="mt-4 font-display text-sm font-semibold text-[var(--text-primary)]">
                Creating {title.toLowerCase()}
              </p>
              <p className="mt-1 tabular-nums text-xs text-[var(--text-secondary)]">
                Target around age {slot.targetAge}
              </p>
              <button
                type="button"
                onClick={() => onCancelPortrait(keyId)}
                className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cancel</span>
              </button>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
              <AlertCircle
                className="h-6 w-6 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <p className="mt-3 font-display text-sm font-semibold text-[var(--text-primary)]">
                {slot.status === 'cancelled' ? 'Portrait paused' : `${title} could not finish`}
              </p>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
                {slot.error?.message ||
                  'Portrait generation was interrupted. Your apparent age result is preserved.'}
              </p>
              <button
                type="button"
                onClick={() => onRetryPortrait(keyId)}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-primary-ink)] hover:brightness-95"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry portrait</span>
              </button>
            </div>
          )}
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2 px-1">
          <div>
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              {title}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              AI-generated visual interpretation
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="tabular-nums text-xs font-medium text-[var(--text-secondary)]">
              Age {slot.targetAge}
            </span>
            {slot.status === 'completed' && (
              <button
                type="button"
                onClick={() => onRetryPortrait(keyId)}
                title={`Regenerate ${title}`}
                aria-label={`Regenerate ${title}`}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderTodayCard = () => (
    <div className="flex flex-col">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-[var(--accent-secondary)]/50 bg-[var(--bg-elevated)] shadow-[var(--shadow-soft)] dark:border-[var(--accent-primary)]/50">
        <img
          src={originalImageDataUrl}
          alt="Your uploaded portrait today"
          className="h-full w-full object-cover"
        />
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openFullscreenForKey('today')}
            aria-label="Expand Today portrait"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-black/55 text-white backdrop-blur-sm hover:bg-black/75"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => downloadDataUrl(originalImageDataUrl, 'agelens-today.jpg')}
            aria-label="Download Today portrait"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-black/55 text-white backdrop-blur-sm hover:bg-black/75"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2 px-1">
        <div>
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            You Today
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">Your uploaded portrait</p>
        </div>
        <span className="tabular-nums text-xs font-medium text-[var(--text-primary)]">
          Est. {estimatedAge}
        </span>
      </div>
    </div>
  );

  const activeTimelineSlot: PortraitSlotState | undefined = journeyPortraits[selectedTargetAge];
  const generatedTimelineAges = Object.entries(journeyPortraits)
    .filter(([, s]) => s.status === 'completed' && s.portrait)
    .map(([age]) => Number(age))
    .sort((a, b) => a - b);

  const compareLeftItem =
    readyPortraitsList.find((p) => p.key === compareLeftKey) ?? readyPortraitsList[0];
  const compareRightItem =
    readyPortraitsList.find((p) => p.key === compareRightKey) ?? readyPortraitsList[readyPortraitsList.length - 1];

  const comparisonSummary = useMemo(() => {
    if (parsedActualAge === null) return null;
    const diff = parsedActualAge - estimatedAge;
    if (diff === 0) {
      return {
        headline: 'Right on your chronological age',
        note: 'Visual cues in this portrait align closely with your actual age.',
      };
    }
    if (diff > 0) {
      return {
        headline: `${diff} ${diff === 1 ? 'year' : 'years'} younger`,
        note: `In this photograph, you appear ${diff} ${diff === 1 ? 'year' : 'years'} younger than ${parsedActualAge}. Lighting and expression play a big role.`,
      };
    }
    const abs = Math.abs(diff);
    return {
      headline: `${abs} ${abs === 1 ? 'year' : 'years'} older`,
      note: `In this photograph, you appear ${abs} ${abs === 1 ? 'year' : 'years'} older than ${parsedActualAge}. Lighting, contrast, and camera angle often shift apparent age.`,
    };
  }, [parsedActualAge, estimatedAge]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8 lg:py-14">
      {/* Primary Apparent Age Reveal */}
      <section className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-soft)] sm:p-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <p className="text-sm font-medium text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
            Apparent age discovery
          </p>

          <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span
              aria-live="polite"
              className="font-display text-6xl font-bold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-7xl"
            >
              {displayedAge}
            </span>
            <span className="font-display text-2xl font-semibold text-[var(--text-secondary)]">
              years old
            </span>
          </div>

          {analysis.ageRangeMin !== null && analysis.ageRangeMax !== null && (
            <p className="mt-2 tabular-nums text-sm font-medium text-[var(--text-primary)]">
              Estimated apparent range: {analysis.ageRangeMin}–{analysis.ageRangeMax} years
              <span className="mx-2 text-[var(--text-secondary)]" aria-hidden="true">·</span>
              <span className="capitalize text-[var(--text-secondary)]">
                {analysis.confidenceLevel} clarity
              </span>
            </p>
          )}

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
            {analysis.summary}
          </p>

          <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            {analysis.uncertaintyNote ||
              'Apparent age reflects visual cues in this photograph and is not verified chronological age.'}
          </p>

          {/* Optional Actual Age Comparison */}
          <div className="mt-7 border-t border-[var(--border-subtle)] pt-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <label
                  htmlFor="actual-age-input"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Compare with your actual age (optional)
                </label>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Never saved permanently—kept only for this session.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="actual-age-input"
                  type="number"
                  min={5}
                  max={110}
                  inputMode="numeric"
                  placeholder="Enter age"
                  value={actualAgeInput}
                  onChange={(e) => setActualAgeInput(e.target.value)}
                  className="h-10 w-28 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
                />
                {actualAgeInput && (
                  <button
                    type="button"
                    onClick={() => setActualAgeInput('')}
                    className="h-10 rounded-lg px-2.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {comparisonSummary && (
              <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <p className="font-display text-base font-semibold text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
                  {comparisonSummary.headline}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {comparisonSummary.note}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Quick Action Controls & Original Thumbnail */}
        <div className="flex flex-col justify-between gap-6 border-t border-[var(--border-subtle)] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
          <div className="flex items-center gap-4">
            <img
              src={originalImageDataUrl}
              alt="Source portrait thumbnail"
              className="h-24 w-20 shrink-0 rounded-xl border border-[var(--border-subtle)] object-cover"
            />
            <div>
              <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Portrait quality: <span className="capitalize">{analysis.qualityAssessment.quality}</span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {analysis.visualCues.slice(0, 2).join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--accent-primary-ink)] hover:brightness-95 whitespace-nowrap"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Create share card</span>
            </button>

            <button
              type="button"
              onClick={onStartOver}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>New photo</span>
            </button>
          </div>
        </div>
      </section>

      {/* Through the Years: Three Portraits */}
      <section className="mt-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Through the years
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Side-by-side portraits grounded in your facial structure and natural lighting.
            </p>
          </div>
        </div>

        {/* Desktop 3-up composition */}
        <div className="hidden grid-cols-3 gap-6 md:grid">
          {renderTransformedSlot('Younger You', 'younger', youngerSlot)}
          {renderTodayCard()}
          {renderTransformedSlot('Future You', 'older', olderSlot)}
        </div>

        {/* Mobile swipeable carousel */}
        <div className="md:hidden">
          <div
            onTouchStart={(e) => {
              touchStartXRef.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (touchStartXRef.current === null) return;
              const diff = e.changedTouches[0].clientX - touchStartXRef.current;
              if (diff > 45 && mobileSlideIdx > 0) setMobileSlideIdx((i) => i - 1);
              if (diff < -45 && mobileSlideIdx < 2) setMobileSlideIdx((i) => i + 1);
              touchStartXRef.current = null;
            }}
          >
            {mobileSlideIdx === 0 && renderTransformedSlot('Younger You', 'younger', youngerSlot)}
            {mobileSlideIdx === 1 && renderTodayCard()}
            {mobileSlideIdx === 2 && renderTransformedSlot('Future You', 'older', olderSlot)}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              disabled={mobileSlideIdx === 0}
              onClick={() => setMobileSlideIdx((i) => Math.max(0, i - 1))}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-2">
              {['Younger', 'Today', 'Future'].map((lbl, idx) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setMobileSlideIdx(idx)}
                  aria-label={`View ${lbl}`}
                  className={`h-2.5 rounded-full transition-all ${
                    mobileSlideIdx === idx
                      ? 'w-7 bg-[var(--accent-secondary)] dark:bg-[var(--accent-primary)]'
                      : 'w-2.5 bg-[var(--border-subtle)]'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              disabled={mobileSlideIdx === 2}
              onClick={() => setMobileSlideIdx((i) => Math.min(2, i + 1))}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Age Journey Timeline */}
      <section className="mt-16 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="text-sm font-medium text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
              Your Age Journey
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Explore any chapter along the timeline
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Slide to choose a target age, then confirm to render that specific chapter. Portraits are generated on demand so you stay in control.
            </p>

            {/* Slider + Prev/Next */}
            <div className="mt-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Selected target age
                </span>
                <span className="font-display text-3xl font-bold tabular-nums text-[var(--text-primary)]">
                  {selectedTargetAge} yrs
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Previous age (-5 years)"
                  onClick={() => setSelectedTargetAge((a) => Math.max(15, a - 5))}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <label htmlFor="age-journey-slider" className="sr-only">
                  Select target age
                </label>
                <input
                  id="age-journey-slider"
                  type="range"
                  min={15}
                  max={90}
                  step={1}
                  value={selectedTargetAge}
                  onChange={(e) => setSelectedTargetAge(Number(e.target.value))}
                  className="agelens-slider w-full"
                />

                <button
                  type="button"
                  aria-label="Next age (+5 years)"
                  onClick={() => setSelectedTargetAge((a) => Math.min(90, a + 5))}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Milestone quick buttons */}
              <div className="mt-5 flex flex-wrap gap-2">
                {TIMELINE_MILESTONES.map((age) => {
                  const isGenerated = journeyPortraits[age]?.status === 'completed';
                  const isSelected = selectedTargetAge === age;
                  return (
                    <button
                      key={age}
                      type="button"
                      onClick={() => setSelectedTargetAge(age)}
                      className={`h-9 rounded-lg border px-3 text-xs font-medium tabular-nums transition-colors ${
                        isSelected
                          ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)] text-white dark:border-[var(--accent-primary)] dark:bg-[var(--accent-primary)] dark:text-[var(--accent-primary-ink)]'
                          : isGenerated
                          ? 'border-[var(--accent-secondary)]/50 bg-[var(--bg-surface)] text-[var(--text-primary)] dark:border-[var(--accent-primary)]/50'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {age}
                      {isGenerated ? ' ✓' : ''}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <span className="text-xs text-[var(--text-secondary)]">
                  {activeTimelineSlot?.status === 'completed'
                    ? `Age ${selectedTargetAge} portrait ready`
                    : activeTimelineSlot?.status === 'processing'
                    ? `Generating age ${selectedTargetAge} portrait…`
                    : `Not yet generated · ready on your command`}
                </span>

                {activeTimelineSlot?.status === 'processing' ? (
                  <button
                    type="button"
                    onClick={() => onCancelTargetAge(selectedTargetAge)}
                    className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                  >
                    Cancel generation
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onGenerateTargetAge(selectedTargetAge)}
                    className="h-10 rounded-xl bg-[var(--accent-primary)] px-5 text-xs font-semibold text-[var(--accent-primary-ink)] hover:brightness-95"
                  >
                    {activeTimelineSlot?.status === 'completed'
                      ? `Regenerate age ${selectedTargetAge}`
                      : `Generate age ${selectedTargetAge} portrait`}
                  </button>
                )}
              </div>
            </div>

            {/* Filmstrip of already generated timeline ages */}
            {generatedTimelineAges.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                  Generated chapters in this session
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {generatedTimelineAges.map((age) => {
                    const p: GeneratedPortrait | undefined = journeyPortraits[age]?.portrait;
                    if (!p) return null;
                    return (
                      <button
                        key={age}
                        type="button"
                        onClick={() => setSelectedTargetAge(age)}
                        className={`flex items-center gap-2 rounded-xl border p-1.5 pr-3 text-xs font-medium transition-colors ${
                          selectedTargetAge === age
                            ? 'border-[var(--accent-secondary)] bg-[var(--bg-elevated)] dark:border-[var(--accent-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                        }`}
                      >
                        <img
                          src={p.imageDataUrl}
                          alt={`Age ${age}`}
                          className="h-9 w-7 rounded-md object-cover"
                        />
                        <span className="tabular-nums text-[var(--text-primary)]">{age} yrs</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right: Active Timeline Stage Viewer */}
          <div className="lg:col-span-6">
            <div className="mx-auto max-w-md">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-[var(--shadow-soft)]">
                {activeTimelineSlot?.status === 'completed' && activeTimelineSlot.portrait ? (
                  <>
                    <img
                      src={activeTimelineSlot.portrait.imageDataUrl}
                      alt={`Age ${selectedTargetAge} visual interpretation`}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute right-3 top-3 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openFullscreenForKey(`age-${selectedTargetAge}`)}
                        aria-label={`Expand Age ${selectedTargetAge}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-black/55 text-white backdrop-blur-sm hover:bg-black/75"
                      >
                        <Maximize2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadDataUrl(
                            activeTimelineSlot.portrait!.imageDataUrl,
                            `agelens-age-${selectedTargetAge}.jpg`
                          )
                        }
                        aria-label={`Download Age ${selectedTargetAge}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-black/55 text-white backdrop-blur-sm hover:bg-black/75"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                ) : activeTimelineSlot?.status === 'processing' ? (
                  <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]" />
                    <p className="mt-4 font-display text-base font-semibold text-[var(--text-primary)]">
                      Rendering age {selectedTargetAge}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      Preserving your likeness and natural lighting…
                    </p>
                  </div>
                ) : activeTimelineSlot?.status === 'error' ? (
                  <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                    <AlertCircle className="h-7 w-7 text-amber-600 dark:text-amber-400" />
                    <p className="mt-3 font-display text-base font-semibold text-[var(--text-primary)]">
                      Could not create age {selectedTargetAge}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {activeTimelineSlot.error?.message}
                    </p>
                    <button
                      type="button"
                      onClick={() => onGenerateTargetAge(selectedTargetAge)}
                      className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-primary-ink)]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Retry age {selectedTargetAge}</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                    <p className="font-display text-4xl font-bold tabular-nums text-[var(--text-primary)]">
                      {selectedTargetAge}
                    </p>
                    <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                      Age {selectedTargetAge} preview not generated yet
                    </p>
                    <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
                      Click “Generate age {selectedTargetAge} portrait” to create this milestone when you are ready.
                    </p>
                    <button
                      type="button"
                      onClick={() => onGenerateTargetAge(selectedTargetAge)}
                      className="mt-6 h-10 rounded-xl bg-[var(--accent-primary)] px-5 text-xs font-semibold text-[var(--accent-primary-ink)] hover:brightness-95"
                    >
                      Generate age {selectedTargetAge} portrait
                    </button>
                  </div>
                )}
              </div>

              {activeTimelineSlot?.status === 'completed' && (
                <p className="mt-2.5 text-center text-xs text-[var(--text-secondary)]">
                  Age {selectedTargetAge} · AI-generated visual interpretation
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Side-by-Side Interactive Comparison */}
      {readyPortraitsList.length >= 2 && compareLeftItem && compareRightItem && (
        <section className="mt-16 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Compare any two stages
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Choose any two portraits from your session and drag across the frame to notice subtle shifts in facial contours, skin, and hair.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="compare-left"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Left portrait
                </label>
                <select
                  id="compare-left"
                  value={compareLeftItem.key}
                  onChange={(e) => setCompareLeftKey(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                >
                  {readyPortraitsList.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="compare-right"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Right portrait
                </label>
                <select
                  id="compare-right"
                  value={compareRightItem.key}
                  onChange={(e) => setCompareRightKey(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                >
                  {readyPortraitsList.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <CompareSlider
              leftImage={compareLeftItem.imageSrc}
              rightImage={compareRightItem.imageSrc}
              leftLabel={compareLeftItem.title}
              rightLabel={compareRightItem.title}
              leftAlt={compareLeftItem.title}
              rightAlt={compareRightItem.title}
              aspectClass="aspect-[3/4] max-h-[520px] max-w-md mx-auto"
            />
          </div>
        </section>
      )}

      {/* Privacy & Session Deletion Bar */}
      <section className="mt-16 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Finished exploring?
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Your session expires automatically in 30 minutes, or you can erase all uploaded and generated images immediately.
          </p>
        </div>

        <button
          type="button"
          disabled={deleting}
          onClick={async () => {
            setDeleting(true);
            await onDeleteAllPhotos();
            setDeleting(false);
          }}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 text-xs font-semibold text-red-700 hover:bg-red-500/20 dark:text-red-300"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>{deleting ? 'Deleting…' : 'Delete My Photos'}</span>
        </button>
      </section>

      {galleryIdx !== null && (
        <FullscreenGallery
          items={galleryItems}
          activeIndex={galleryIdx}
          onChangeIndex={setGalleryIdx}
          onClose={() => setGalleryIdx(null)}
        />
      )}

      <ShareCardModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        estimatedAge={estimatedAge}
        ageRange={
          analysis.ageRangeMin !== null && analysis.ageRangeMax !== null
            ? [analysis.ageRangeMin, analysis.ageRangeMax]
            : null
        }
        actualAge={parsedActualAge}
        availablePortraits={shareablePortraits}
      />
    </div>
  );
}
