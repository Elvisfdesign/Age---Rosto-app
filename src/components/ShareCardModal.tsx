import { useEffect, useState } from 'react';
import { Check, Download, Share2, X } from 'lucide-react';
import type { ShareCardStyle, ShareFormat } from '../types/agelens';
import { downloadDataUrl, renderShareCardCanvas } from '../utils/imageProcessing';

export interface ShareablePortrait {
  key: 'younger' | 'today' | 'older';
  title: string;
  ageLabel: string;
  imageSrc: string;
}

interface ShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  estimatedAge: number;
  ageRange?: [number, number] | null;
  actualAge?: number | null;
  availablePortraits: ShareablePortrait[];
}

const FORMATS: Array<{ id: ShareFormat; label: string; dims: string }> = [
  { id: 'ig-post', label: 'Instagram Post', dims: '1080 × 1350' },
  { id: 'square', label: 'Square Post', dims: '1080 × 1080' },
  { id: 'ig-story', label: 'Story / Reel', dims: '1080 × 1920' },
  { id: 'landscape', label: 'Landscape', dims: '1920 × 1080' },
];

const STYLES: Array<{ id: ShareCardStyle; label: string }> = [
  { id: 'editorial', label: 'Editorial' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'classic', label: 'Classic' },
];

const BG_SWATCHES = [
  { hex: '#F7F7F2', name: 'Warm Chalk' },
  { hex: '#F4F1EA', name: 'Soft Linen' },
  { hex: '#FFFFFF', name: 'Crisp White' },
  { hex: '#121411', name: 'Deep Slate' },
  { hex: '#223329', name: 'Forest Moss' },
];

export function ShareCardModal({
  isOpen,
  onClose,
  estimatedAge,
  ageRange,
  actualAge,
  availablePortraits,
}: ShareCardModalProps) {
  const [format, setFormat] = useState<ShareFormat>('ig-post');
  const [style, setStyle] = useState<ShareCardStyle>('editorial');
  const [cardTheme, setCardTheme] = useState<'light' | 'dark'>('light');
  const [bgColor, setBgColor] = useState<string>('#F7F7F2');
  const [showAgeLabels, setShowAgeLabels] = useState(true);
  const [showComparison, setShowComparison] = useState(Boolean(actualAge));
  const [visibleKeys, setVisibleKeys] = useState<Array<'younger' | 'today' | 'older'>>(() =>
    availablePortraits.map((p) => p.key)
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState<string | null>(null);

  useEffect(() => {
    setVisibleKeys(availablePortraits.map((p) => p.key));
  }, [availablePortraits]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const selected = availablePortraits.filter((p) => visibleKeys.includes(p.key));
    if (selected.length === 0) return;

    setRendering(true);
    renderShareCardCanvas({
      format,
      style,
      theme: cardTheme,
      customBgColor: bgColor,
      showAgeLabels,
      showActualComparison: showComparison && Boolean(actualAge),
      estimatedAge,
      ageRange,
      actualAge,
      portraits: selected,
    })
      .then((url) => {
        if (!cancelled) {
          setPreviewUrl(url);
          setRendering(false);
        }
      })
      .catch(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    format,
    style,
    cardTheme,
    bgColor,
    showAgeLabels,
    showComparison,
    estimatedAge,
    ageRange,
    actualAge,
    availablePortraits,
    visibleKeys,
  ]);

  if (!isOpen) return null;

  const togglePortraitKey = (key: 'younger' | 'today' | 'older') => {
    setVisibleKeys((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev; // Keep at least 1
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  };

  const handleNativeShare = async () => {
    if (!previewUrl) return;
    try {
      const res = await fetch(previewUrl);
      const blob = await res.blob();
      const file = new File([blob], `agelens-${format}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'My AgeLens Journey',
          text: `My estimated apparent age is ${estimatedAge} on AgeLens.`,
          files: [file],
        });
        setSharedFeedback('Shared successfully');
        setTimeout(() => setSharedFeedback(null), 2500);
        return;
      }
    } catch {
      // fall back to download if cancelled or unsupported
    }
    downloadDataUrl(previewUrl, `agelens-${format}.png`);
    setSharedFeedback('Downloaded image ready for Instagram, WhatsApp, or TikTok');
    setTimeout(() => setSharedFeedback(null), 3000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Customize share card"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Create your share card
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Safe-margin exports ready for Instagram, WhatsApp, TikTok, and family keepsakes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share studio"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Preview Canvas */}
          <div className="flex items-center justify-center bg-[var(--bg-canvas)] p-6 lg:col-span-7">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Live share card preview"
                className={`max-h-[60vh] rounded-xl border border-[var(--border-subtle)] shadow-[var(--shadow-soft)] object-contain transition-opacity ${
                  rendering ? 'opacity-65' : 'opacity-100'
                }`}
              />
            ) : (
              <div className="flex h-80 w-64 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)]">
                Generating preview…
              </div>
            )}
          </div>

          {/* Customization Controls */}
          <div className="space-y-6 border-t border-[var(--border-subtle)] p-6 lg:col-span-5 lg:border-l lg:border-t-0">
            {/* Format */}
            <div>
              <p className="mb-2.5 text-xs font-semibold text-[var(--text-primary)]">
                Export format
              </p>
              <div className="grid grid-cols-2 gap-2">
                {FORMATS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      format === f.id
                        ? 'border-[var(--accent-secondary)] bg-[var(--bg-elevated)] dark:border-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] hover:bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[var(--text-primary)]">{f.label}</p>
                    <p className="tabular-nums text-[11px] text-[var(--text-secondary)]">{f.dims}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Style */}
            <div>
              <p className="mb-2.5 text-xs font-semibold text-[var(--text-primary)]">
                Card style
              </p>
              <div className="grid grid-cols-4 gap-2">
                {STYLES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setStyle(s.id);
                      if (s.id === 'cinematic') {
                        setCardTheme('dark');
                        setBgColor('#121411');
                      }
                    }}
                    className={`h-9 rounded-lg border text-xs font-medium transition-colors ${
                      style === s.id
                        ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)] text-white dark:border-[var(--accent-primary)] dark:bg-[var(--accent-primary)] dark:text-[var(--accent-primary-ink)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Background & Theme */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Backdrop color
                </p>
                <div className="flex gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setCardTheme('light');
                      setBgColor('#F7F7F2');
                    }}
                    className={`rounded px-2 py-0.5 ${
                      cardTheme === 'light'
                        ? 'bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCardTheme('dark');
                      setBgColor('#121411');
                    }}
                    className={`rounded px-2 py-0.5 ${
                      cardTheme === 'dark'
                        ? 'bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Dark
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {BG_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-label={swatch.name}
                    onClick={() => {
                      setBgColor(swatch.hex);
                      setCardTheme(
                        swatch.hex === '#121411' || swatch.hex === '#223329' ? 'dark' : 'light'
                      );
                    }}
                    style={{ backgroundColor: swatch.hex }}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border transition-transform ${
                      bgColor === swatch.hex
                        ? 'scale-110 border-[var(--accent-secondary)] ring-2 ring-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    {bgColor === swatch.hex && (
                      <Check
                        className={`h-4 w-4 ${
                          swatch.hex === '#121411' || swatch.hex === '#223329'
                            ? 'text-white'
                            : 'text-[#191B19]'
                        }`}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Visible Portraits */}
            <div>
              <p className="mb-2.5 text-xs font-semibold text-[var(--text-primary)]">
                Visible portraits
              </p>
              <div className="flex flex-wrap gap-2">
                {availablePortraits.map((p) => {
                  const active = visibleKeys.includes(p.key);
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => togglePortraitKey(p.key)}
                      className={`h-9 rounded-lg border px-3 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[var(--accent-secondary)] bg-[var(--bg-elevated)] text-[var(--text-primary)] dark:border-[var(--accent-primary)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {p.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
              <label className="flex cursor-pointer items-center justify-between text-sm text-[var(--text-primary)]">
                <span>Show age labels</span>
                <input
                  type="checkbox"
                  checked={showAgeLabels}
                  onChange={(e) => setShowAgeLabels(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent-secondary)] dark:accent-[var(--accent-primary)]"
                />
              </label>

              {actualAge && (
                <label className="flex cursor-pointer items-center justify-between text-sm text-[var(--text-primary)]">
                  <span>Include actual age comparison</span>
                  <input
                    type="checkbox"
                    checked={showComparison}
                    onChange={(e) => setShowComparison(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent-secondary)] dark:accent-[var(--accent-primary)]"
                  />
                </label>
              )}
            </div>

            {/* Export Actions */}
            <div className="space-y-2.5 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!previewUrl}
                  onClick={() =>
                    previewUrl && downloadDataUrl(previewUrl, `agelens-${format}.png`)
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-primary-ink)] hover:brightness-95 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download</span>
                </button>

                <button
                  type="button"
                  disabled={!previewUrl}
                  onClick={handleNativeShare}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-50"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>Share</span>
                </button>
              </div>

              {sharedFeedback && (
                <p className="text-center text-xs font-medium text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
                  {sharedFeedback}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
