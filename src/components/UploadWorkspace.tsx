import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  FlipHorizontal,
  RotateCcw,
  RotateCw,
  Shield,
  Trash2,
  Upload,
  ZoomIn,
} from 'lucide-react';
import { exportCroppedPortrait, type CropParams } from '../utils/imageProcessing';

interface UploadWorkspaceProps {
  onBackHome: () => void;
  onOpenPrivacy: () => void;
  onSubmitPhoto: (payload: {
    dataUrl: string;
    base64: string;
    mimeType: string;
    aspectRatio: '3:4' | '1:1';
    consentAccepted: boolean;
  }) => void;
}

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 12 * 1024 * 1024; // 12MB raw before client optimization

export function UploadWorkspace({
  onBackHome,
  onOpenPrivacy,
  onSubmitPhoto,
}: UploadWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewBoxRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const [sourceDataUrl, setSourceDataUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  // Crop & prepare state
  const [crop, setCrop] = useState<CropParams>({
    rotationDeg: 0,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    aspectRatio: '3:4',
  });
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [preparing, setPreparing] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startCamera = async (mode: 'user' | 'environment' = facingMode) => {
    setCameraError(null);
    setUploadError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera capture is not available in this browser. Please upload a photo from your device instead.'
      );
      return;
    }

    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 1280 },
          height: { ideal: 1600 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch (err) {
      const e = err as { name?: string };
      if (e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was declined. You can allow camera access in your browser bar, or upload a portrait from your device.'
        );
      } else {
        setCameraError(
          'Could not connect to a camera on this device. Please choose a photo from your files instead.'
        );
      }
      setCameraActive(false);
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    stopCamera();
    setSourceDataUrl(dataUrl);
    setCrop({
      rotationDeg: 0,
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
      aspectRatio: '3:4',
    });
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setCameraError(null);

    if (!ACCEPTED_TYPES.has(file.type)) {
      setUploadError('Please choose a JPG, JPEG, PNG, or WebP photograph.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setUploadError('This file is over 12 MB. Please select a smaller photograph.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        stopCamera();
        setSourceDataUrl(reader.result);
        setCrop({
          rotationDeg: 0,
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
          aspectRatio: '3:4',
        });
      }
    };
    reader.onerror = () => {
      setUploadError('We could not read that file. Please try another photograph.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  };

  const handleRepositionStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: crop.offsetX,
      oy: crop.offsetY,
    };
  };

  const handleRepositionMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOriginRef.current || !previewBoxRef.current) return;
    const rect = previewBoxRef.current.getBoundingClientRect();
    const dx = (e.clientX - dragOriginRef.current.x) / (rect.width * 0.5);
    const dy = (e.clientY - dragOriginRef.current.y) / (rect.height * 0.5);
    setCrop((prev) => ({
      ...prev,
      offsetX: Math.max(-0.85, Math.min(0.85, dragOriginRef.current!.ox + dx)),
      offsetY: Math.max(-0.85, Math.min(0.85, dragOriginRef.current!.oy + dy)),
    }));
  };

  const handleRepositionEnd = () => {
    dragOriginRef.current = null;
  };

  const handleContinue = async () => {
    if (!sourceDataUrl || !consentAccepted || preparing) return;
    setPreparing(true);
    setUploadError(null);
    try {
      const prepared = await exportCroppedPortrait(sourceDataUrl, crop);
      onSubmitPhoto({
        ...prepared,
        consentAccepted: true,
      });
    } catch {
      setUploadError('We could not prepare this image for analysis. Please try another photo.');
      setPreparing(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-8 lg:py-14">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onBackHome();
          }}
          className="inline-flex h-10 items-center gap-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to home</span>
        </button>

        <span className="text-xs text-[var(--text-secondary)]">
          JPG, PNG, or WebP · Temporary session processing
        </span>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Left: Upload / Camera / Cropper */}
        <div className="lg:col-span-7">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {sourceDataUrl ? 'Prepare your portrait' : 'Choose your portrait'}
          </h1>
          <p className="mt-2 text-base text-[var(--text-secondary)]">
            {sourceDataUrl
              ? 'Drag to center your face, rotate if needed, and confirm below when you are ready.'
              : 'Upload a clear photograph or use your device camera to start your age discovery.'}
          </p>

          {(uploadError || cameraError) && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-[var(--text-primary)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{uploadError || cameraError}</span>
            </div>
          )}

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          {/* Stage 1A: Live Camera Viewfinder */}
          {cameraActive && !sourceDataUrl && (
            <div className="mt-7 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-soft)]">
              <div className="relative aspect-[3/4] max-h-[520px] w-full bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-10 rounded-full border border-white/30"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] p-4">
                <button
                  type="button"
                  onClick={stopCamera}
                  className="h-11 rounded-xl border border-[var(--border-subtle)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={captureFromCamera}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-6 text-sm font-semibold text-[var(--accent-primary-ink)] hover:brightness-95"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Take photo</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = facingMode === 'user' ? 'environment' : 'user';
                    setFacingMode(next);
                    startCamera(next);
                  }}
                  aria-label="Switch camera"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] px-3.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  <FlipHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Flip</span>
                </button>
              </div>
            </div>
          )}

          {/* Stage 1B: Dropzone + Camera Trigger */}
          {!cameraActive && !sourceDataUrl && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`mt-7 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-16 text-center transition-colors ${
                dragOver
                  ? 'border-[var(--accent-secondary)] bg-[var(--bg-elevated)] dark:border-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
                <Upload className="h-6 w-6" aria-hidden="true" />
              </div>

              <h2 className="mt-5 font-display text-lg font-semibold text-[var(--text-primary)]">
                Drag and drop your photo here
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Supports JPG, JPEG, PNG, and WebP photographs
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--accent-primary-ink)] hover:brightness-95 transition-all"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Browse from device</span>
                </button>

                <button
                  type="button"
                  onClick={() => startCamera()}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Use camera</span>
                </button>
              </div>
            </div>
          )}

          {/* Stage 2: Interactive Crop, Rotate & Prepare */}
          {sourceDataUrl && (
            <div className="mt-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
              <div className="flex flex-col items-center">
                <div
                  ref={previewBoxRef}
                  onPointerDown={handleRepositionStart}
                  onPointerMove={handleRepositionMove}
                  onPointerUp={handleRepositionEnd}
                  onPointerCancel={handleRepositionEnd}
                  className={`relative w-full max-w-[360px] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#191B19] cursor-grab active:cursor-grabbing touch-none ${
                    crop.aspectRatio === '1:1' ? 'aspect-square' : 'aspect-[3/4]'
                  }`}
                  aria-label="Drag to reposition your portrait"
                >
                  <img
                    src={sourceDataUrl}
                    alt="Uploaded portrait preview"
                    draggable={false}
                    className="h-full w-full object-cover select-none"
                    style={{
                      transform: `translate(${crop.offsetX * 50}%, ${crop.offsetY * 50}%) rotate(${crop.rotationDeg}deg) scale(${crop.zoom})`,
                      transformOrigin: 'center center',
                    }}
                  />
                  {/* Subtle rule-of-thirds guide */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 border border-white/15"
                  />
                </div>

                {/* Controls row */}
                <div className="mt-5 flex w-full flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCrop((p) => ({ ...p, rotationDeg: (p.rotationDeg - 90) % 360 }))
                      }
                      aria-label="Rotate left 90 degrees"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCrop((p) => ({ ...p, rotationDeg: (p.rotationDeg + 90) % 360 }))
                      }
                      aria-label="Rotate right 90 degrees"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <RotateCw className="h-4 w-4" />
                    </button>

                    <div className="ml-1 flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
                      {(['3:4', '1:1'] as const).map((ratio) => (
                        <button
                          key={ratio}
                          type="button"
                          onClick={() => setCrop((p) => ({ ...p, aspectRatio: ratio }))}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                            crop.aspectRatio === ratio
                              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {ratio}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <ZoomIn className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
                    <label htmlFor="crop-zoom" className="sr-only">
                      Zoom portrait
                    </label>
                    <input
                      id="crop-zoom"
                      type="range"
                      min={1}
                      max={2.4}
                      step={0.05}
                      value={crop.zoom}
                      onChange={(e) =>
                        setCrop((p) => ({ ...p, zoom: Number(e.target.value) }))
                      }
                      className="agelens-slider w-28 sm:w-32"
                    />
                  </div>
                </div>

                {/* Replace / Remove */}
                <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent-secondary)] dark:hover:text-[var(--accent-primary)]"
                    >
                      Replace photo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSourceDataUrl(null);
                        setConsentAccepted(false);
                      }}
                      className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-red-600 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setCrop((p) => ({ ...p, zoom: 1, offsetX: 0, offsetY: 0, rotationDeg: 0 }))
                    }
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Reset framing
                  </button>
                </div>
              </div>

              {/* Explicit Consent Checkbox */}
              <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-[var(--border-subtle)] accent-[var(--accent-secondary)] dark:accent-[var(--accent-primary)]"
                  />
                  <span className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    I confirm that I have permission to upload this photograph, and I understand that AgeLens processes it temporarily to estimate apparent age and create illustrative portraits for personal exploration.{' '}
                    <button
                      type="button"
                      onClick={onOpenPrivacy}
                      className="font-medium text-[var(--text-primary)] underline underline-offset-2"
                    >
                      Privacy policy
                    </button>
                  </span>
                </label>

                <button
                  type="button"
                  disabled={!consentAccepted || preparing}
                  onClick={handleContinue}
                  className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-6 text-sm font-semibold text-[var(--accent-primary-ink)] transition-all hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>{preparing ? 'Preparing photo…' : 'Discover my age journey'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Photography Guidance & Privacy */}
        <aside className="lg:col-span-5 lg:pt-14">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7">
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Tips for the most lifelike portraits
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Great lighting and clear facial details help keep your identity consistent across every age.
            </p>

            <ul className="mt-5 space-y-3.5 text-sm text-[var(--text-primary)]">
              {[
                'Use soft, natural daylight facing your face evenly.',
                'Keep your face clearly visible without sunglasses or hands covering features.',
                'Avoid heavy social filters or overly retouched images.',
                'Look comfortably toward the camera with a relaxed expression.',
                'Choose a sharp, well-focused photograph.',
              ].map((tip) => (
                <li key={tip} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span className="text-[var(--text-secondary)]">{tip}</span>
                </li>
              ))}
            </ul>

            <div className="mt-7 border-t border-[var(--border-subtle)] pt-5">
              <div className="flex items-start gap-3">
                <Shield
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-secondary)] dark:text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <div className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  <strong className="font-medium text-[var(--text-primary)]">
                    Temporary processing only.
                  </strong>{' '}
                  Your photograph and generated images expire automatically in 30 minutes and can be deleted instantly from your results screen.
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
