import crypto from 'node:crypto';
import type { AgeAnalysisResult, GeneratedPortrait } from '../../src/types/agelens.ts';

export const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes automatic expiration

export interface StoredSession {
  id: string;
  createdAt: number;
  expiresAt: number;
  originalImageBase64: string;
  originalMimeType: string;
  aspectRatio: string;
  analysis: Omit<AgeAnalysisResult, 'sessionId' | 'expiresAt'>;
  portraits: Map<string, GeneratedPortrait>;
}

const sessions = new Map<string, StoredSession>();
const activeJobs = new Map<string, AbortController>();

// Periodic sweep to enforce retention limits and remove expired photos from memory
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now >= session.expiresAt) {
      session.portraits.clear();
      session.originalImageBase64 = '';
      sessions.delete(id);
    }
  }
}, 5 * 60 * 1000);

if (typeof cleanupTimer.unref === 'function') {
  cleanupTimer.unref();
}

export function createEphemeralSession(params: {
  originalImageBase64: string;
  originalMimeType: string;
  aspectRatio: string;
  analysis: Omit<AgeAnalysisResult, 'sessionId' | 'expiresAt'>;
}): StoredSession {
  const id = crypto.randomUUID();
  const now = Date.now();
  const session: StoredSession = {
    id,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
    originalImageBase64: params.originalImageBase64,
    originalMimeType: params.originalMimeType,
    aspectRatio: params.aspectRatio,
    analysis: params.analysis,
    portraits: new Map(),
  };
  sessions.set(id, session);
  return session;
}

export function getEphemeralSession(sessionId: string): StoredSession | null {
  const session = sessions.get(sessionId);
  if (!session) return null;
  if (Date.now() >= session.expiresAt) {
    deleteEphemeralSession(sessionId);
    return null;
  }
  return session;
}

export function updateSessionAnalysis(
  sessionId: string,
  originalImageBase64: string,
  originalMimeType: string,
  analysis: Omit<AgeAnalysisResult, 'sessionId' | 'expiresAt'>
): StoredSession | null {
  const session = getEphemeralSession(sessionId);
  if (!session) return null;
  session.originalImageBase64 = originalImageBase64;
  session.originalMimeType = originalMimeType;
  session.analysis = analysis;
  session.expiresAt = Date.now() + SESSION_TTL_MS;
  return session;
}

export function deleteEphemeralSession(sessionId: string): boolean {
  const session = sessions.get(sessionId);
  if (!session) return false;
  session.portraits.clear();
  session.originalImageBase64 = '';
  sessions.delete(sessionId);
  return true;
}

export function registerJobController(jobKey: string): AbortController {
  const existing = activeJobs.get(jobKey);
  if (existing) {
    existing.abort();
  }
  const controller = new AbortController();
  activeJobs.set(jobKey, controller);
  return controller;
}

export function clearJobController(jobKey: string): void {
  activeJobs.delete(jobKey);
}

export function cancelJob(jobKey: string): boolean {
  const controller = activeJobs.get(jobKey);
  if (!controller) return false;
  controller.abort();
  activeJobs.delete(jobKey);
  return true;
}
