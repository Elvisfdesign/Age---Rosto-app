import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { FaceBox, PortraitKind } from './src/types/agelens.ts';
import { AIProviderError, aiProvider } from './server/ai/provider.ts';
import { createRateLimiter, validateImagePayload } from './server/middleware/rateLimit.ts';
import {
  SESSION_TTL_MS,
  cancelJob,
  clearJobController,
  createEphemeralSession,
  deleteEphemeralSession,
  getEphemeralSession,
  registerJobController,
  updateSessionAnalysis,
} from './server/store/ephemeralStore.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', true);
app.use(express.json({ limit: '12mb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 45,
  message: 'Too many requests right now. Please pause briefly and try again.',
});

const aiLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  maxRequests: 24,
  message: 'You have reached the temporary generation limit. Please wait a few minutes before creating more portraits.',
});

app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  const key = process.env.GEMINI_API_KEY?.trim();
  res.json({
    status: 'ok',
    provider: aiProvider.name,
    aiConfigured: Boolean(key && key !== 'MY_GEMINI_API_KEY'),
    retentionMinutes: Math.round(SESSION_TTL_MS / 60000),
  });
});

app.post('/api/analyze', aiLimiter, async (req, res) => {
  try {
    const {
      imageBase64,
      mimeType,
      aspectRatio,
      consentAccepted,
      selectedFaceBox,
      existingSessionId,
    } = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
      aspectRatio?: unknown;
      consentAccepted?: unknown;
      selectedFaceBox?: FaceBox;
      existingSessionId?: string;
    };

    if (consentAccepted !== true) {
      res.status(400).json({
        code: 'CONSENT_REQUIRED',
        message: 'Please confirm that you have permission to use this photograph before continuing.',
      });
      return;
    }

    const validation = validateImagePayload(imageBase64, mimeType);
    if (!validation.valid) {
      res.status(400).json({ code: validation.code, message: validation.message });
      return;
    }

    const safeAspectRatio =
      typeof aspectRatio === 'string' &&
      ['1:1', '3:4', '4:3', '2:3', '3:2', '4:5', '5:4'].includes(aspectRatio)
        ? aspectRatio
        : '3:4';

    const analysis = await aiProvider.analyzePhoto({
      imageBase64: validation.cleanBase64,
      mimeType: validation.mimeType,
      selectedFaceBox,
    });

    const session = existingSessionId
      ? updateSessionAnalysis(
          existingSessionId,
          validation.cleanBase64,
          validation.mimeType,
          analysis
        ) ??
        createEphemeralSession({
          originalImageBase64: validation.cleanBase64,
          originalMimeType: validation.mimeType,
          aspectRatio: safeAspectRatio,
          analysis,
        })
      : createEphemeralSession({
          originalImageBase64: validation.cleanBase64,
          originalMimeType: validation.mimeType,
          aspectRatio: safeAspectRatio,
          analysis,
        });

    res.json({
      sessionId: session.id,
      expiresAt: session.expiresAt,
      ...analysis,
    });
  } catch (err) {
    if (err instanceof AIProviderError) {
      res.status(err.statusCode).json({
        code: err.code,
        message: err.message,
        retryable: err.retryable,
      });
      return;
    }
    res.status(500).json({
      code: 'SERVER_ERROR',
      message: 'Something unexpected happened while analyzing your photograph.',
    });
  }
});

app.post('/api/sessions/:sessionId/transform', aiLimiter, async (req, res) => {
  const { sessionId } = req.params;
  const session = getEphemeralSession(sessionId);

  if (!session) {
    res.status(404).json({
      code: 'SESSION_EXPIRED',
      message: 'Your temporary photo session has expired or was deleted. Please upload your photo again.',
    });
    return;
  }

  const { targetAge, kind, jobId } = req.body as {
    targetAge?: unknown;
    kind?: unknown;
    jobId?: unknown;
  };

  if (typeof targetAge !== 'number' || !Number.isFinite(targetAge) || targetAge < 5 || targetAge > 105) {
    res.status(400).json({
      code: 'INVALID_TARGET_AGE',
      message: 'Please choose a target age between 5 and 105 years.',
    });
    return;
  }

  const safeKind: PortraitKind =
    kind === 'younger' || kind === 'older' || kind === 'target' ? kind : 'target';
  const roundedAge = Math.round(targetAge);
  const cacheKey = `${safeKind}:${roundedAge}`;

  const cached = session.portraits.get(cacheKey);
  if (cached) {
    res.json({ portrait: cached, cached: true });
    return;
  }

  const resolvedJobId = typeof jobId === 'string' && jobId ? jobId : crypto.randomUUID();
  const jobKey = `${sessionId}:${resolvedJobId}`;
  const controller = registerJobController(jobKey);

  try {
    const currentAge = session.analysis.estimatedAge ?? 32;
    const result = await aiProvider.generateAgedPortrait({
      imageBase64: session.originalImageBase64,
      mimeType: session.originalMimeType,
      currentEstimatedAge: currentAge,
      targetAge: roundedAge,
      kind: safeKind,
      aspectRatio: session.aspectRatio,
      signal: controller.signal,
    });

    const label =
      safeKind === 'younger'
        ? 'Younger You'
        : safeKind === 'older'
        ? 'Future You'
        : `Age ${roundedAge}`;

    const portrait = {
      id: crypto.randomUUID(),
      kind: safeKind,
      targetAge: roundedAge,
      label,
      imageDataUrl: `data:${result.mimeType};base64,${result.imageBase64}`,
      createdAt: Date.now(),
      aiGeneratedLabel: 'AI-generated visual interpretation',
    };

    session.portraits.set(cacheKey, portrait);
    res.json({ portrait, cached: false });
  } catch (err) {
    if (err instanceof AIProviderError) {
      res.status(err.statusCode).json({
        code: err.code,
        message: err.message,
        retryable: err.retryable,
      });
      return;
    }
    res.status(500).json({
      code: 'TRANSFORM_FAILED',
      message: 'Unable to generate this portrait right now. Please try again.',
      retryable: true,
    });
  } finally {
    clearJobController(jobKey);
  }
});

app.post('/api/sessions/:sessionId/jobs/:jobId/cancel', (req, res) => {
  const { sessionId, jobId } = req.params;
  const cancelled = cancelJob(`${sessionId}:${jobId}`);
  res.json({ cancelled });
});

app.delete('/api/sessions/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const deleted = deleteEphemeralSession(sessionId);
  res.json({ deleted });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgeLens server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
