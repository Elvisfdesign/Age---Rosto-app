export type ThemePreference = 'light' | 'dark' | 'system';

export interface FaceBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export interface FaceCandidate {
  id: string;
  box: FaceBox;
  label: string;
  confidence: number;
}

export interface QualityAssessment {
  quality: 'good' | 'fair' | 'poor';
  lighting: string;
  sharpness: string;
  visibility: string;
  issue?: string;
  tips: string[];
}

export interface AgeAnalysisResult {
  sessionId: string;
  expiresAt: number;
  faceCount: number;
  faces: FaceCandidate[];
  selectedFaceId?: string;
  qualityAssessment: QualityAssessment;
  estimatedAge: number | null;
  ageRangeMin: number | null;
  ageRangeMax: number | null;
  confidenceLevel: 'high' | 'moderate' | 'low';
  uncertaintyNote: string;
  summary: string;
  visualCues: string[];
}

export type PortraitKind = 'younger' | 'older' | 'target';

export type PortraitGenerationStatus =
  | 'idle'
  | 'queued'
  | 'processing'
  | 'completed'
  | 'error'
  | 'cancelled';

export interface GeneratedPortrait {
  id: string;
  kind: PortraitKind;
  targetAge: number;
  label: string;
  imageDataUrl: string;
  createdAt: number;
  aiGeneratedLabel: string;
}

export interface PortraitSlotState {
  status: PortraitGenerationStatus;
  targetAge: number;
  portrait?: GeneratedPortrait;
  error?: {
    code: string;
    message: string;
    retryable: boolean;
  };
}

export type AppView =
  | 'home'
  | 'upload'
  | 'processing'
  | 'results'
  | 'privacy';

export type ShareCardStyle = 'editorial' | 'minimal' | 'cinematic' | 'classic';
export type ShareFormat = 'ig-post' | 'square' | 'ig-story' | 'landscape';
