import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomePage } from './components/HomePage';
import { PrivacyPage } from './components/PrivacyPage';
import { ProcessingExperience } from './components/ProcessingExperience';
import { ResultsExperience } from './components/ResultsExperience';
import { UploadWorkspace } from './components/UploadWorkspace';
import { ThemeProvider } from './context/ThemeContext';
import type {
  AgeAnalysisResult,
  AppView,
  FaceCandidate,
  PortraitKind,
  PortraitSlotState,
} from './types/agelens';

interface PreparedPhotoPayload {
  dataUrl: string;
  base64: string;
  mimeType: string;
  aspectRatio: '3:4' | '1:1';
  consentAccepted: boolean;
}

function createJobId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function computeYoungerAndOlderTargets(estimatedAge: number): {
  youngerAge: number;
  olderAge: number;
} {
  const youngerAge =
    estimatedAge <= 22 ? Math.max(8, estimatedAge - 10) : Math.max(16, Math.round(estimatedAge * 0.55));
  const olderAge =
    estimatedAge >= 68 ? Math.min(92, estimatedAge + 16) : Math.min(84, Math.max(estimatedAge + 28, 65));
  return { youngerAge, olderAge };
}

function AgeLensShell() {
  const [view, setView] = useState<AppView>('home');
  const [preparedPhoto, setPreparedPhoto] = useState<PreparedPhotoPayload | null>(null);
  const [stageIndex, setStageIndex] = useState(0);
  const [analysis, setAnalysis] = useState<AgeAnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<{
    code: string;
    message: string;
    retryable?: boolean;
  } | null>(null);

  const [youngerSlot, setYoungerSlot] = useState<PortraitSlotState>({
    status: 'idle',
    targetAge: 20,
  });
  const [olderSlot, setOlderSlot] = useState<PortraitSlotState>({
    status: 'idle',
    targetAge: 68,
  });
  const [journeyPortraits, setJourneyPortraits] = useState<Record<number, PortraitSlotState>>({});
  const [deletedBanner, setDeletedBanner] = useState(false);

  const activeJobsRef = useRef<Map<string, { jobId: string; abort: AbortController }>>(new Map());

  const cancelAllClientJobs = useCallback((sessionId?: string) => {
    for (const [key, entry] of activeJobsRef.current.entries()) {
      entry.abort.abort();
      if (sessionId) {
        fetch(`/api/sessions/${sessionId}/jobs/${entry.jobId}/cancel`, {
          method: 'POST',
        }).catch(() => {});
      }
      activeJobsRef.current.delete(key);
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelAllClientJobs();
    };
  }, [cancelAllClientJobs]);

  const navigate = useCallback((target: AppView, anchorId?: string) => {
    setView(target);
    if (anchorId) {
      setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const requestPortrait = useCallback(
    async (
      sessionId: string,
      kind: PortraitKind,
      targetAge: number,
      onUpdate: (next: PortraitSlotState) => void
    ) => {
      const jobKey = kind === 'target' ? `target-${targetAge}` : kind;
      const existing = activeJobsRef.current.get(jobKey);
      if (existing) {
        existing.abort.abort();
      }

      const jobId = createJobId();
      const abort = new AbortController();
      activeJobsRef.current.set(jobKey, { jobId, abort });

      onUpdate({ status: 'processing', targetAge });

      try {
        const res = await fetch(`/api/sessions/${sessionId}/transform`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: abort.signal,
          body: JSON.stringify({ targetAge, kind, jobId }),
        });
        const data = await res.json();

        if (!res.ok) {
          onUpdate({
            status: data.code === 'CANCELLED' ? 'cancelled' : 'error',
            targetAge,
            error: {
              code: data.code || 'PORTRAIT_FAILED',
              message:
                data.message || 'We could not render this portrait right now. You can retry individually.',
              retryable: data.retryable !== false,
            },
          });
          return;
        }

        onUpdate({
          status: 'completed',
          targetAge,
          portrait: data.portrait,
        });
      } catch (err) {
        const isAbort = (err as { name?: string })?.name === 'AbortError';
        onUpdate({
          status: isAbort ? 'cancelled' : 'error',
          targetAge,
          error: isAbort
            ? undefined
            : {
                code: 'NETWORK_ERROR',
                message: 'Connection was interrupted. Click Retry to generate this portrait.',
                retryable: true,
              },
        });
      } finally {
        const current = activeJobsRef.current.get(jobKey);
        if (current?.jobId === jobId) {
          activeJobsRef.current.delete(jobKey);
        }
      }
    },
    []
  );

  const launchDualTransformations = useCallback(
    (result: AgeAnalysisResult) => {
      const age = result.estimatedAge ?? 32;
      const { youngerAge, olderAge } = computeYoungerAndOlderTargets(age);

      // Fire younger and older generation concurrently without blocking results reveal
      void Promise.allSettled([
        requestPortrait(result.sessionId, 'younger', youngerAge, setYoungerSlot),
        requestPortrait(result.sessionId, 'older', olderAge, setOlderSlot),
      ]);
    },
    [requestPortrait]
  );

  const runAnalysis = useCallback(
    async (
      payload: PreparedPhotoPayload,
      selectedFace?: FaceCandidate,
      existingSessionId?: string
    ) => {
      setAnalysisError(null);
      setStageIndex(0);

      const t1 = setTimeout(() => setStageIndex((s) => Math.max(s, 1)), 450);
      const t2 = setTimeout(() => setStageIndex((s) => Math.max(s, 2)), 1100);

      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: payload.base64,
            mimeType: payload.mimeType,
            aspectRatio: payload.aspectRatio,
            consentAccepted: payload.consentAccepted,
            selectedFaceBox: selectedFace?.box,
            existingSessionId,
          }),
        });

        clearTimeout(t1);
        clearTimeout(t2);

        const data = await res.json();
        if (!res.ok) {
          setAnalysisError({
            code: data.code || 'ANALYSIS_FAILED',
            message:
              data.message || 'We could not analyze this photograph right now. Please try again.',
            retryable: data.retryable !== false,
          });
          return;
        }

        const result: AgeAnalysisResult = {
          ...data,
          selectedFaceId: selectedFace?.id,
        };
        setAnalysis(result);

        // If multi-face selection or poor quality/no face needs attention, pause in ProcessingExperience
        if ((result.faceCount > 1 && !selectedFace) || result.faceCount === 0 || result.qualityAssessment.quality === 'poor') {
          return;
        }

        // Reveal apparent age immediately and launch parallel portrait generations!
        setStageIndex(3);
        setView('results');
        launchDualTransformations(result);
      } catch {
        clearTimeout(t1);
        clearTimeout(t2);
        setAnalysisError({
          code: 'NETWORK_ERROR',
          message: 'Network connection failed while reaching the server. Please try again.',
          retryable: true,
        });
      }
    },
    [launchDualTransformations]
  );

  const handleSubmitPhoto = (payload: PreparedPhotoPayload) => {
    setDeletedBanner(false);
    setPreparedPhoto(payload);
    setAnalysis(null);
    setJourneyPortraits({});
    setYoungerSlot({ status: 'idle', targetAge: 20 });
    setOlderSlot({ status: 'idle', targetAge: 68 });
    setView('processing');
    void runAnalysis(payload);
  };

  const handleSelectFace = (face: FaceCandidate) => {
    if (!preparedPhoto || !analysis) return;
    void runAnalysis(preparedPhoto, face, analysis.sessionId);
  };

  const handleProceedWithQualityWarning = () => {
    if (!analysis) return;
    setView('results');
    launchDualTransformations(analysis);
  };

  const handleCancelPortrait = (kind: 'younger' | 'older') => {
    const entry = activeJobsRef.current.get(kind);
    if (entry) {
      entry.abort.abort();
      if (analysis?.sessionId) {
        fetch(`/api/sessions/${analysis.sessionId}/jobs/${entry.jobId}/cancel`, {
          method: 'POST',
        }).catch(() => {});
      }
      activeJobsRef.current.delete(kind);
    }
    if (kind === 'younger') {
      setYoungerSlot((s) => ({ ...s, status: 'cancelled' }));
    } else {
      setOlderSlot((s) => ({ ...s, status: 'cancelled' }));
    }
  };

  const handleGenerateTargetAge = (targetAge: number) => {
    if (!analysis) return;
    void requestPortrait(analysis.sessionId, 'target', targetAge, (next) => {
      setJourneyPortraits((prev) => ({ ...prev, [targetAge]: next }));
    });
  };

  const handleCancelTargetAge = (targetAge: number) => {
    const jobKey = `target-${targetAge}`;
    const entry = activeJobsRef.current.get(jobKey);
    if (entry) {
      entry.abort.abort();
      if (analysis?.sessionId) {
        fetch(`/api/sessions/${analysis.sessionId}/jobs/${entry.jobId}/cancel`, {
          method: 'POST',
        }).catch(() => {});
      }
      activeJobsRef.current.delete(jobKey);
    }
    setJourneyPortraits((prev) => ({
      ...prev,
      [targetAge]: { status: 'cancelled', targetAge },
    }));
  };

  const handleDeleteAllPhotos = async () => {
    const sid = analysis?.sessionId;
    cancelAllClientJobs(sid);
    if (sid) {
      await fetch(`/api/sessions/${sid}`, { method: 'DELETE' }).catch(() => {});
    }
    setPreparedPhoto(null);
    setAnalysis(null);
    setJourneyPortraits({});
    setYoungerSlot({ status: 'idle', targetAge: 20 });
    setOlderSlot({ status: 'idle', targetAge: 68 });
    setDeletedBanner(true);
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Header currentView={view} onNavigate={navigate} />

      {deletedBanner && (
        <div
          role="status"
          className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-center text-xs font-medium text-[var(--text-primary)]"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]" />
            All uploaded and generated photographs have been erased from memory.
          </span>
          <button
            type="button"
            onClick={() => setDeletedBanner(false)}
            className="ml-3 underline text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Dismiss
          </button>
        </div>
      )}

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {view === 'home' && <HomePage onNavigate={navigate} />}

            {view === 'upload' && (
              <UploadWorkspace
                onBackHome={() => navigate('home')}
                onOpenPrivacy={() => navigate('privacy')}
                onSubmitPhoto={handleSubmitPhoto}
              />
            )}

            {view === 'processing' && preparedPhoto && (
              <ProcessingExperience
                uploadedImageDataUrl={preparedPhoto.dataUrl}
                stageIndex={stageIndex}
                analysis={analysis}
                error={analysisError}
                onSelectFace={handleSelectFace}
                onProceedWithQualityWarning={handleProceedWithQualityWarning}
                onRetryAnalysis={() => void runAnalysis(preparedPhoto)}
                onChooseAnotherPhoto={() => setView('upload')}
                onCancel={() => {
                  cancelAllClientJobs(analysis?.sessionId);
                  setView('upload');
                }}
              />
            )}

            {view === 'results' && preparedPhoto && analysis && (
              <ResultsExperience
                originalImageDataUrl={preparedPhoto.dataUrl}
                analysis={analysis}
                youngerSlot={youngerSlot}
                olderSlot={olderSlot}
                journeyPortraits={journeyPortraits}
                onRetryPortrait={(kind) =>
                  void requestPortrait(
                    analysis.sessionId,
                    kind,
                    kind === 'younger' ? youngerSlot.targetAge : olderSlot.targetAge,
                    kind === 'younger' ? setYoungerSlot : setOlderSlot
                  )
                }
                onCancelPortrait={handleCancelPortrait}
                onGenerateTargetAge={handleGenerateTargetAge}
                onCancelTargetAge={handleCancelTargetAge}
                onDeleteAllPhotos={handleDeleteAllPhotos}
                onStartOver={() => {
                  cancelAllClientJobs(analysis.sessionId);
                  setView('upload');
                }}
              />
            )}

            {view === 'privacy' && (
              <PrivacyPage
                hasActiveSession={Boolean(analysis?.sessionId)}
                onDeleteSession={handleDeleteAllPhotos}
                onBack={() => navigate(analysis ? 'results' : 'home')}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AgeLensShell />
    </ThemeProvider>
  );
}
