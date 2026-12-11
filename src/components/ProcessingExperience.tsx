import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Check, Loader2, RefreshCw, Users } from 'lucide-react';
import type { AgeAnalysisResult, FaceCandidate } from '../types/agelens';

interface ProcessingExperienceProps {
  uploadedImageDataUrl: string;
  stageIndex: number; // 0..5 real stage
  analysis: AgeAnalysisResult | null;
  error: { code: string; message: string; retryable?: boolean } | null;
  onSelectFace: (face: FaceCandidate) => void;
  onProceedWithQualityWarning: () => void;
  onRetryAnalysis: () => void;
  onChooseAnotherPhoto: () => void;
  onCancel: () => void;
}

const REAL_STAGES = [
  'Preparing your photo',
  'Finding your face',
  'Estimating your apparent age',
  'Creating your younger portrait',
  'Creating your older portrait',
  'Preparing your age journey',
];

const REFLECTIONS = [
  'Every face tells a story.',
  'Exploring different chapters of your life.',
  'Bringing your age journey together.',
];

export function ProcessingExperience({
  uploadedImageDataUrl,
  stageIndex,
  analysis,
  error,
  onSelectFace,
  onProceedWithQualityWarning,
  onRetryAnalysis,
  onChooseAnotherPhoto,
  onCancel,
}: ProcessingExperienceProps) {
  const [reflectionIdx, setReflectionIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setReflectionIdx((prev) => (prev + 1) % REFLECTIONS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  // Edge Case 1: Multiple faces detected -> interactive picker
  if (analysis && analysis.faceCount > 1 && !analysis.selectedFaceId) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-8">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-soft)] sm:p-10">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>{analysis.faceCount} people detected</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Who would you like to explore?
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Select one person in the photograph to estimate their apparent age and generate their portraits.
          </p>

          <div className="mt-7 grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-7">
              <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#191B19]">
                <img
                  src={uploadedImageDataUrl}
                  alt="Uploaded group photograph"
                  className="block h-auto w-full"
                />
                {analysis.faces.map((face, index) => {
                  const top = `${face.box.ymin / 10}%`;
                  const left = `${face.box.xmin / 10}%`;
                  const width = `${(face.box.xmax - face.box.xmin) / 10}%`;
                  const height = `${(face.box.ymax - face.box.ymin) / 10}%`;
                  return (
                    <button
                      key={face.id}
                      type="button"
                      onClick={() => onSelectFace(face)}
                      aria-label={`Select ${face.label || `person ${index + 1}`}`}
                      style={{ top, left, width, height }}
                      className="group absolute rounded-xl border-2 border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 transition-colors hover:bg-[var(--accent-primary)]/25"
                    >
                      <span className="absolute -top-3 left-2 rounded-md bg-[var(--accent-primary)] px-2 py-0.5 font-display text-xs font-bold text-[var(--accent-primary-ink)] shadow-sm">
                        {index + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 md:col-span-5">
              <div className="space-y-2.5">
                {analysis.faces.map((face, index) => (
                  <button
                    key={face.id}
                    type="button"
                    onClick={() => onSelectFace(face)}
                    className="flex w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3.5 text-left transition-colors hover:border-[var(--accent-secondary)] hover:bg-[var(--bg-elevated)] dark:hover:border-[var(--accent-primary)]"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Person {index + 1}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {face.label}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
                      Analyze
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onChooseAnotherPhoto}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Choose another photo</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Edge Case 2: No face detected or poor quality blocking
  if (analysis && (analysis.faceCount === 0 || analysis.qualityAssessment.quality === 'poor')) {
    const noFace = analysis.faceCount === 0;
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-8">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 shadow-[var(--shadow-soft)] sm:p-10">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-400">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                {noFace
                  ? 'We could not spot a clear face in this photo'
                  : 'This photo may be difficult to read accurately'}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {analysis.qualityAssessment.issue ||
                  (noFace
                    ? 'Try uploading a portrait where your face is facing the camera in clear, even daylight.'
                    : 'Lighting, blur, or angle may affect age estimation and facial detail preservation.')}
              </p>
            </div>
          </div>

          {analysis.qualityAssessment.tips.length > 0 && (
            <ul className="mt-6 space-y-2 border-t border-[var(--border-subtle)] pt-5 text-sm text-[var(--text-secondary)]">
              {analysis.qualityAssessment.tips.map((tip) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <span aria-hidden="true">·</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onChooseAnotherPhoto}
              className="h-11 rounded-xl bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--accent-primary-ink)] hover:brightness-95"
            >
              Choose a clearer photo
            </button>

            {!noFace && analysis.estimatedAge !== null && (
              <button
                type="button"
                onClick={onProceedWithQualityWarning}
                className="h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                Continue anyway
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Edge Case 3: Analysis request error
  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-8">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 shadow-[var(--shadow-soft)] sm:p-9">
          <div className="flex items-start gap-3.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
                We hit a pause while analyzing your photo
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {error.message}
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {error.retryable !== false && (
              <button
                type="button"
                onClick={onRetryAnalysis}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--accent-primary-ink)] hover:brightness-95"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Try again</span>
              </button>
            )}
            <button
              type="button"
              onClick={onChooseAnotherPhoto}
              className="h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              Choose another photo
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Calm real-stage progress experience
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-8 lg:py-16">
      <div className="grid grid-cols-1 items-center gap-10 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-soft)] sm:p-10 md:grid-cols-12">
        {/* Left: Calm photo preview */}
        <div className="md:col-span-5">
          <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
            <img
              src={uploadedImageDataUrl}
              alt="Portrait currently being analyzed"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Right: Authentic processing stages */}
        <div className="md:col-span-7">
          <p className="text-sm font-medium text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
            {REFLECTIONS[reflectionIdx]}
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Examining your portrait
          </h1>

          <ol className="mt-7 space-y-3.5" aria-live="polite">
            {REAL_STAGES.map((label, idx) => {
              const done = idx < stageIndex;
              const active = idx === stageIndex;
              return (
                <li key={label} className="flex items-center gap-3 text-sm">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs transition-colors ${
                      done
                        ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)] text-white dark:border-[var(--accent-primary)] dark:bg-[var(--accent-primary)] dark:text-[var(--accent-primary-ink)]'
                        : active
                        ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)] dark:border-[var(--accent-primary)] dark:text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {done ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : active ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <span className="tabular-nums">{idx + 1}</span>
                    )}
                  </span>
                  <span
                    className={
                      done || active
                        ? 'font-medium text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="mt-8 border-t border-[var(--border-subtle)] pt-5">
            <button
              type="button"
              onClick={onCancel}
              className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Cancel and go back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
