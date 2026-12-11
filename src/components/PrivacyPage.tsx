import { ArrowLeft, Clock, EyeOff, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';

interface PrivacyPageProps {
  hasActiveSession: boolean;
  onDeleteSession: () => Promise<void>;
  onBack: () => void;
}

export function PrivacyPage({
  hasActiveSession,
  onDeleteSession,
  onBack,
}: PrivacyPageProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-8 lg:py-16">
      <button
        type="button"
        onClick={onBack}
        className="mb-8 inline-flex h-10 items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back</span>
      </button>

      <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
        Privacy & Responsible AI
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
        Photographs of yourself are deeply personal. AgeLens is designed around temporary processing, clear expectations, and direct control over your images.
      </p>

      <div className="mt-10 space-y-6">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <Clock className="mt-1 h-5 w-5 shrink-0 text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Temporary memory-only retention
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                Uploaded photos and generated portraits are held solely in ephemeral server memory for up to 30 minutes so you can compare stages, explore the timeline, and export share cards. Nothing is written to a permanent database or public gallery.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <EyeOff className="mt-1 h-5 w-5 shrink-0 text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                No facial identity recognition or model training
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                AgeLens never performs biometric identity matching, never searches who you are, and never uses your photographs to train AI models. Optional chronological ages you enter for comparison are never stored permanently.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                How AI providers process your photo
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                Your cropped portrait is transmitted securely over HTTPS to our backend server and forwarded to Google Gemini APIs solely to estimate apparent age and render your requested age interpretations. Your photograph is only processed after you grant explicit consent.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <Sparkles className="mt-1 h-5 w-5 shrink-0 text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Creative exploration, not verified truth
              </h2>
              <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                <li>· Estimated apparent age is approximate and reflects lighting, expression, and camera cues—not verified chronological age.</li>
                <li>· Generated younger and older portraits are creative visual simulations, not historical reconstructions or medical/genetic predictions.</li>
                <li>· AgeLens is intended strictly for personal curiosity and entertainment, never for legal age verification, hiring, or medical decisions.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {hasActiveSession && (
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-500/30 bg-red-500/5 p-6">
          <div>
            <p className="font-display text-base font-semibold text-[var(--text-primary)]">
              Active photo session detected
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              You can erase your current uploaded and generated photos from memory right now.
            </p>
          </div>
          <button
            type="button"
            onClick={onDeleteSession}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 text-xs font-semibold text-red-700 hover:bg-red-500/20 dark:text-red-300"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Delete My Photos</span>
          </button>
        </div>
      )}
    </div>
  );
}
