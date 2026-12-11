import { useEffect, useState } from 'react';
import { ArrowRight, Camera, Clock, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import type { AppView } from '../types/agelens';
import { CompareSlider } from './CompareSlider';

interface HomePageProps {
  onNavigate: (view: AppView, anchorId?: string) => void;
}

const HERO_TRIO = [
  {
    id: 'younger',
    stage: 'Younger',
    age: 'Age 22',
    caption: 'Early twenties portrait',
    src: '/src/assets/images/hero_maya_younger_1796996602664.jpg',
    alt: 'Editorial portrait of a woman in her early twenties beside a sunlit window',
  },
  {
    id: 'present',
    stage: 'Today',
    age: 'Age 38',
    caption: 'Present-day portrait',
    src: '/src/assets/images/hero_maya_present_1796996603336.jpg',
    alt: 'Editorial portrait of the same woman in her late thirties beside a sunlit window',
  },
  {
    id: 'older',
    stage: 'Future',
    age: 'Age 70',
    caption: 'Later-life interpretation',
    src: '/src/assets/images/hero_maya_older_1796996603221.jpg',
    alt: 'Editorial portrait of the same woman at age seventy with natural silver hair beside a sunlit window',
  },
] as const;

const JOURNEY_MILESTONES = [
  { age: 18, note: 'Late teens · fresh energy and softer contours' },
  { age: 25, note: 'Mid twenties · early adulthood expression' },
  { age: 35, note: 'Mid thirties · defined structure and warmth' },
  { age: 45, note: 'Mid forties · subtle character lines emerge' },
  { age: 65, note: 'Mid sixties · silver streaks and seasoned poise' },
  { age: 85, note: 'Eighties · rich texture and lived-in grace' },
];

export function HomePage({ onNavigate }: HomePageProps) {
  const [activeHeroIdx, setActiveHeroIdx] = useState(1);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [exampleMode, setExampleMode] = useState<'slider' | 'side-by-side'>('slider');
  const [previewMilestoneAge, setPreviewMilestoneAge] = useState(65);

  useEffect(() => {
    if (hoverPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = setInterval(() => {
      setActiveHeroIdx((prev) => (prev + 1) % HERO_TRIO.length);
    }, 3600);
    return () => clearInterval(timer);
  }, [hoverPaused]);

  const activeMilestone =
    JOURNEY_MILESTONES.find((m) => m.age === previewMilestoneAge) ?? JOURNEY_MILESTONES[4];

  return (
    <div>
      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-8 lg:pb-28 lg:pt-16">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Typographic Anchor */}
          <div className="lg:col-span-5">
            <p className="mb-4 text-sm font-medium text-[var(--text-secondary)]">
              Personal portrait discovery
            </p>
            <h1
              className="font-display font-bold tracking-tight text-[var(--text-primary)] leading-[1.06]"
              style={{ fontSize: 'clamp(2.5rem, 4.3vw, 3.85rem)', textWrap: 'balance' }}
            >
              See yourself through time.
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Discover how old you look today, revisit a younger version of yourself, and explore how you might look years from now.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-[var(--accent-primary)] px-6 text-sm font-semibold text-[var(--accent-primary-ink)] shadow-[var(--shadow-card)] hover:brightness-95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>Try my photo</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('home', 'how-it-works')}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>See how it works</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
              <span>One clear portrait</span>
              <span aria-hidden="true">·</span>
              <span>No permanent photo storage</span>
              <span aria-hidden="true">·</span>
              <span>Shareable keepsakes</span>
            </div>
          </div>

          {/* Right Photography-Driven Editorial Triptych */}
          <div
            className="lg:col-span-7"
            onMouseEnter={() => setHoverPaused(true)}
            onMouseLeave={() => setHoverPaused(false)}
          >
            <div className="grid grid-cols-3 items-end gap-3 sm:gap-5">
              {HERO_TRIO.map((item, idx) => {
                const isActive = idx === activeHeroIdx;
                const staggerClass =
                  idx === 1 ? 'lg:-translate-y-4' : idx === 2 ? 'lg:translate-y-2' : '';

                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveHeroIdx(idx)}
                    animate={{
                      scale: isActive ? 1.02 : 0.97,
                      opacity: isActive ? 1 : 0.78,
                    }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className={`group relative text-left focus-visible:outline-2 rounded-2xl ${staggerClass}`}
                  >
                    <div
                      className={`relative aspect-[3/4] w-full overflow-hidden rounded-2xl border bg-[var(--bg-elevated)] transition-shadow duration-300 ${
                        isActive
                          ? 'border-[var(--accent-secondary)] dark:border-[var(--accent-primary)] shadow-[var(--shadow-soft)]'
                          : 'border-[var(--border-subtle)]'
                      }`}
                    >
                      <img
                        src={item.src}
                        alt={item.alt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
                      />
                      <div className="absolute inset-x-3 bottom-3 flex items-baseline justify-between gap-2 text-white">
                        <span className="font-display text-xs font-semibold sm:text-sm">
                          {item.stage}
                        </span>
                        <span className="tabular-nums text-[11px] font-medium text-white/85 sm:text-xs">
                          {item.age}
                        </span>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
              <span>
                Focused chapter: <strong className="font-medium text-[var(--text-primary)]">{HERO_TRIO[activeHeroIdx].stage} ({HERO_TRIO[activeHeroIdx].age})</strong>
              </span>
              <span className="hidden sm:inline">Click any portrait to preview a decade</span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Transformation Example */}
      <section
        id="explore"
        className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-20 lg:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <div className="mb-4 flex items-center justify-between gap-4">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Interactive comparison · Drag or use arrow keys
                </span>
                <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
                  <button
                    type="button"
                    onClick={() => setExampleMode('slider')}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      exampleMode === 'slider'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Drag slider
                  </button>
                  <button
                    type="button"
                    onClick={() => setExampleMode('side-by-side')}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      exampleMode === 'side-by-side'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Side by side
                  </button>
                </div>
              </div>

              {exampleMode === 'slider' ? (
                <CompareSlider
                  leftImage="/src/assets/images/showcase_julian_present_1796996605017.jpg"
                  rightImage="/src/assets/images/showcase_julian_older_1796996603976.jpg"
                  leftLabel="Today · Age 30"
                  rightLabel="Future · Age 66"
                  leftAlt="Portrait of a 30-year-old man in natural window light"
                  rightAlt="Portrait of the same man interpreted at age 66 with natural silver hair"
                  aspectClass="aspect-[3/4] max-h-[540px] mx-auto"
                />
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                    <div className="aspect-[3/4]">
                      <img
                        src="/src/assets/images/showcase_julian_present_1796996605017.jpg"
                        alt="Portrait of a 30-year-old man in natural window light"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between px-4 py-3 text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">Today</span>
                      <span className="tabular-nums text-[var(--text-secondary)]">Age 30</span>
                    </div>
                  </div>
                  <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                    <div className="aspect-[3/4]">
                      <img
                        src="/src/assets/images/showcase_julian_older_1796996603976.jpg"
                        alt="Portrait of the same man interpreted at age 66"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between px-4 py-3 text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">Future You</span>
                      <span className="tabular-nums text-[var(--text-secondary)]">Age 66</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <p className="text-sm font-medium text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
                Natural resemblance, not filters
              </p>
              <h2
                className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                Your expression, your lighting, across decades.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[var(--text-secondary)]">
                AgeLens studies the proportions, eye warmth, skin tone, and natural light in your photograph to create believable younger and older portraits—avoiding plastic smoothing or exaggerated caricature.
              </p>

              {/* Your Age Journey Preview */}
              <div className="mt-9 border-t border-[var(--border-subtle)] pt-8">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal
                      className="h-4 w-4 text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                      Your Age Journey
                    </h3>
                  </div>
                  <span className="tabular-nums text-sm font-semibold text-[var(--text-primary)]">
                    {previewMilestoneAge} years
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {JOURNEY_MILESTONES.map((m) => {
                    const selected = m.age === previewMilestoneAge;
                    return (
                      <button
                        key={m.age}
                        type="button"
                        onClick={() => setPreviewMilestoneAge(m.age)}
                        className={`h-9 rounded-lg border px-3 text-xs font-medium tabular-nums transition-colors ${
                          selected
                            ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)] text-[var(--accent-secondary-ink)] dark:border-[var(--accent-primary)] dark:bg-[var(--accent-primary)] dark:text-[var(--accent-primary-ink)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {m.age} yrs
                      </button>
                    );
                  })}
                </div>

                <p className="mt-3 text-sm text-[var(--text-secondary)]">
                  {activeMilestone.note}
                </p>

                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent-secondary)] hover:underline dark:text-[var(--accent-primary)]"
                >
                  <span>Start your own timeline</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Simple Three-Step Explanation */}
      <section
        id="how-it-works"
        className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-20 lg:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                How it works
              </p>
              <h2
                className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                Three calm steps from portrait to time travel.
              </h2>
              <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                <div className="aspect-[4/3]">
                  <img
                    src="/src/assets/images/editorial_portrait_session_1796996607516.jpg"
                    alt="Person taking a natural light portrait beside a sunlit window"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5 text-xs text-[var(--text-secondary)]">
                  Soft window daylight with a clear, unedited face produces the most faithful results.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-[var(--border-subtle)]">
              <div className="pb-8">
                <span className="font-display text-sm font-semibold tabular-nums text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
                  01.
                </span>
                <h3 className="mt-2 font-display text-xl font-semibold text-[var(--text-primary)]">
                  Upload or snap a natural portrait
                </h3>
                <p className="mt-2 text-base leading-relaxed text-[var(--text-secondary)]">
                  Drop a favorite JPG, PNG, or WebP photo or capture a fresh frame with your camera. Rotate, crop, or select which person to focus on if more than one face appears.
                </p>
              </div>

              <div className="py-8">
                <span className="font-display text-sm font-semibold tabular-nums text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
                  02.
                </span>
                <h3 className="mt-2 font-display text-xl font-semibold text-[var(--text-primary)]">
                  Reveal your estimated apparent age
                </h3>
                <p className="mt-2 text-base leading-relaxed text-[var(--text-secondary)]">
                  See an honest apparent age estimate and likely range—plus an optional, lighthearted comparison with your actual chronological age that stays private to your session.
                </p>
              </div>

              <div className="pt-8">
                <span className="font-display text-sm font-semibold tabular-nums text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
                  03.
                </span>
                <h3 className="mt-2 font-display text-xl font-semibold text-[var(--text-primary)]">
                  Explore Younger You, Future You & Share Cards
                </h3>
                <p className="mt-2 text-base leading-relaxed text-[var(--text-secondary)]">
                  Compare your portraits side by side, step along any target age from 18 to 85, and export curated cards formatted for Instagram, Stories, WhatsApp, or family keepsakes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Age Comparison Preview & Privacy Reassurance */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-8 lg:grid-cols-2">
          {/* Age Comparison Preview */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-7 sm:p-9">
            <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--text-secondary)]">
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>Optional age comparison</span>
            </div>
            <h3 className="mt-3 font-display text-2xl font-bold text-[var(--text-primary)]">
              Curious how close the guess is?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              After your apparent age appears, you can optionally enter your actual age to see the difference—always framed neutrally and never saved permanently.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-[var(--border-subtle)] pt-6">
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Actual age</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                  40
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Apparent age</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                  34
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Difference</p>
                <p className="mt-1 font-display text-lg font-semibold text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
                  6 yrs younger
                </p>
              </div>
            </div>
          </div>

          {/* Privacy Reassurance */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-7 sm:p-9">
            <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--text-secondary)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Privacy by design</span>
            </div>
            <h3 className="mt-3 font-display text-2xl font-bold text-[var(--text-primary)]">
              Your face is never stored or trained on.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Photographs stay in temporary session memory only, expire automatically after 30 minutes, and can be wiped immediately at any moment with one click on Delete My Photos.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-secondary)]">
              <span>Explicit consent required</span>
              <span aria-hidden="true">·</span>
              <span>No facial recognition</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('privacy')}
                className="font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent-secondary)] dark:hover:text-[var(--accent-primary)]"
              >
                Read privacy commitments
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-20 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-8">
          <h2
            className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            Ready to see your own story across the years?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-[var(--text-secondary)]">
            Start with one favorite portrait or take a quick photo now. Everything stays private to you.
          </p>
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-[var(--accent-primary)] px-7 text-sm font-semibold text-[var(--accent-primary-ink)] shadow-[var(--shadow-card)] hover:brightness-95 active:scale-[0.98] transition-all"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Try my photo</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
