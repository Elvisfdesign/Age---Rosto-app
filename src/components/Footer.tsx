import type { AppView } from '../types/agelens';

interface FooterProps {
  onNavigate: (view: AppView, anchorId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-12">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:px-8 md:flex-row md:items-end">
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]"
          >
            Rosto
          </button>
          <p className="max-w-sm text-sm text-[var(--text-secondary)]">
            Discover yourself through time. Built for personal curiosity, reflection, and sharing with the people you care about.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-[var(--text-secondary)]">
          <button
            type="button"
            onClick={() => onNavigate('home', 'how-it-works')}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home', 'explore')}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Explore
          </button>
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Try my photo
          </button>
          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Privacy & Responsible AI
          </button>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-7xl border-t border-[var(--border-subtle)] px-4 pt-6 sm:px-8">
        <p className="text-xs text-[var(--text-secondary)]">
          Apparent age estimates are approximate and generated portraits are creative visual interpretations for personal exploration only.
        </p>
      </div>
    </footer>
  );
}
