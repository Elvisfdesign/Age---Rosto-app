import { useEffect, useRef, useState } from 'react';
import { Laptop, Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import type { AppView, ThemePreference } from '../types/agelens';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView, anchorId?: string) => void;
}

export function Header({ currentView, onNavigate }: HeaderProps) {
  const { preference, resolvedTheme, setPreference } = useTheme();
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const themeOptions: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Laptop },
  ];

  const ActiveThemeIcon =
    preference === 'system' ? Laptop : resolvedTheme === 'dark' ? Moon : Sun;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md transition-colors">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-8">
        {/* Zone 1: Custom Rosto wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 rounded-md py-1 focus-visible:outline-2"
          aria-label="Rosto home"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="text-[var(--accent-secondary)] dark:text-[var(--accent-primary)] shrink-0"
          >
            <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.75" />
            <circle cx="12" cy="12" r="4.25" stroke="currentColor" strokeWidth="1.75" />
            <path
              d="M12 2.75V6.25M12 17.75V21.25M21.25 12H17.75M6.25 12H2.75"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
            Rosto
          </span>
        </button>

        {/* Zone 2: Clean single-line navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]"
        >
          <button
            type="button"
            onClick={() => onNavigate('home', 'how-it-works')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-[var(--text-primary)] transition-colors border-b border-transparent hover:border-[var(--text-primary)]"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home', 'explore')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-[var(--text-primary)] transition-colors border-b border-transparent hover:border-[var(--text-primary)]"
          >
            Explore
          </button>
          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b ${
              currentView === 'privacy'
                ? 'text-[var(--text-primary)] border-[var(--text-primary)]'
                : 'border-transparent hover:text-[var(--text-primary)] hover:border-[var(--text-primary)]'
            }`}
          >
            Privacy
          </button>
        </nav>

        {/* Zone 3: Theme switcher + Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="relative hidden sm:block" ref={menuRef}>
            <button
              type="button"
              onClick={() => setThemeMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={themeMenuOpen}
              aria-label={`Theme: ${preference}. Switch appearance`}
              className="flex h-10 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap shrink-0"
            >
              <ActiveThemeIcon className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
              <span className="capitalize">{preference}</span>
            </button>

            {themeMenuOpen && (
              <div
                role="menu"
                aria-label="Choose appearance theme"
                className="absolute right-0 mt-2 w-36 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-[var(--shadow-soft)]"
              >
                {themeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = preference === opt.value;
                  return (
                    <button
                      key={opt.value}
                      role="menuitemradio"
                      aria-checked={active}
                      type="button"
                      onClick={() => {
                        setPreference(opt.value);
                        setThemeMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="h-10 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-primary-ink)] hover:brightness-95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            Get Started
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('home', 'how-it-works');
              }}
              className="flex min-h-[44px] items-center rounded-lg px-3 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              How it works
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('home', 'explore');
              }}
              className="flex min-h-[44px] items-center rounded-lg px-3 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('privacy');
              }}
              className="flex min-h-[44px] items-center rounded-lg px-3 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              Privacy & Responsible AI
            </button>
          </div>

          <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
            <p className="mb-2 px-3 text-xs font-medium text-[var(--text-secondary)]">
              Appearance
            </p>
            <div className="grid grid-cols-3 gap-2 px-1">
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = preference === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPreference(opt.value)}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--accent-secondary)] bg-[var(--bg-elevated)] text-[var(--text-primary)] dark:border-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
