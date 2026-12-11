import { GoogleGenAI, Type } from '@google/genai';
import type {
  AgeAnalysisResult,
  FaceBox,
  PortraitKind,
} from '../../src/types/agelens.ts';

export interface AgeAnalysisInput {
  imageBase64: string;
  mimeType: string;
  selectedFaceBox?: FaceBox;
}

export interface PortraitTransformInput {
  imageBase64: string;
  mimeType: string;
  currentEstimatedAge: number;
  targetAge: number;
  kind: PortraitKind;
  aspectRatio?: string;
  signal?: AbortSignal;
}

export interface AgeLensAIProvider {
  readonly name: string;
  analyzePhoto(
    input: AgeAnalysisInput
  ): Promise<Omit<AgeAnalysisResult, 'sessionId' | 'expiresAt'>>;
  generateAgedPortrait(
    input: PortraitTransformInput
  ): Promise<{ imageBase64: string; mimeType: string }>;
}

export class AIProviderError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly retryable: boolean;

  constructor(
    message: string,
    statusCode: number,
    code: string,
    retryable = true
  ) {
    super(message);
    this.name = 'AIProviderError';
    this.statusCode = statusCode;
    this.code = code;
    this.retryable = retryable;
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new AIProviderError(
      'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
      503,
      'API_KEY_MISSING',
      false
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function mapUpstreamError(err: unknown, context: 'analysis' | 'portrait'): AIProviderError {
  if (err instanceof AIProviderError) return err;
  const errObj = err as { status?: number; message?: string; name?: string } | null;
  const msg = errObj?.message ?? String(err ?? 'Unknown AI error');
  const status = errObj?.status;

  if (errObj?.name === 'AbortError' || msg.toLowerCase().includes('aborted')) {
    return new AIProviderError('Generation was cancelled.', 499, 'CANCELLED', true);
  }

  if (status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return new AIProviderError(
      'The configured Gemini API key could not be verified. Please check Settings > Secrets.',
      403,
      'API_KEY_INVALID',
      false
    );
  }

  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota') || msg.includes('billing')) {
    if (context === 'portrait') {
      return new AIProviderError(
        'Portrait generation requires a billing-enabled Gemini API key or available quota. You can update your key in Settings > Secrets and retry without losing your age result.',
        429,
        'PAID_KEY_REQUIRED',
        true
      );
    }
    return new AIProviderError(
      'The analysis service is temporarily busy. Please wait a moment and try again.',
      429,
      'RATE_LIMIT',
      true
    );
  }

  if (status === 404 || msg.includes('NOT_FOUND')) {
    return new AIProviderError(
      'The requested AI portrait model is currently unavailable for this API key configuration.',
      502,
      'MODEL_UNAVAILABLE',
      true
    );
  }

  return new AIProviderError(
    context === 'analysis'
      ? 'We had trouble analyzing this photograph. Please try again or choose another photo.'
      : 'We could not finish rendering this portrait right now. You can retry this portrait individually.',
    502,
    context === 'analysis' ? 'ANALYSIS_FAILED' : 'PORTRAIT_FAILED',
    true
  );
}

const ANALYSIS_MODEL = 'gemini-3.5-flash-lite';
const PORTRAIT_MODEL = process.env.AGELENS_IMAGE_MODEL || 'gemini-3.1-flash-lite-image';

export class GeminiAgeLensProvider implements AgeLensAIProvider {
  readonly name = 'gemini';

  async analyzePhoto(
    input: AgeAnalysisInput
  ): Promise<Omit<AgeAnalysisResult, 'sessionId' | 'expiresAt'>> {
    const ai = getGeminiClient();

    const selectedBoxNote = input.selectedFaceBox
      ? `The user has specifically selected the face inside normalized bounding box [ymin=${input.selectedFaceBox.ymin}, xmin=${input.selectedFaceBox.xmin}, ymax=${input.selectedFaceBox.ymax}, xmax=${input.selectedFaceBox.xmax}] (0-1000 scale). Focus age estimation and quality notes exclusively on that person.`
      : 'Detect all clearly visible human faces in the photograph.';

    const prompt = [
      'You are an expert human portrait photography analyst for AgeLens.',
      'Carefully inspect this uploaded photograph for face detection, image quality, and apparent age estimation.',
      selectedBoxNote,
      'Guidelines:',
      '- Never perform personal identity recognition or guess who the person is.',
      '- Count every distinct visible human face (faceCount). Provide bounding boxes on a 0-1000 normalized scale [ymin, xmin, ymax, xmax] with a friendly positional label such as "Person on left" or "Main subject".',
      '- Assess lighting, sharpness, and face visibility honestly. If no face is visible, or the face is heavily obscured, too dark, or severely blurred, set quality to "poor" and provide helpful photography tips.',
      '- If one face is clearly visible (or a face box was selected), estimate the apparent age as an integer (estimatedAge) and a realistic age range (ageRangeMin, ageRangeMax).',
      '- Keep tone warm, respectful, human, and observational. Never imply that looking younger is better than looking older.',
      '- Clearly explain uncertainty in uncertaintyNote (e.g., lighting, expression, or grooming can shift apparent age by a few years; apparent age is not verified chronological age).',
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: ANALYSIS_MODEL,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: input.mimeType,
                data: input.imageBase64,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              faceCount: { type: Type.INTEGER },
              faces: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    label: { type: Type.STRING },
                    confidence: { type: Type.NUMBER },
                    box: {
                      type: Type.OBJECT,
                      properties: {
                        ymin: { type: Type.INTEGER },
                        xmin: { type: Type.INTEGER },
                        ymax: { type: Type.INTEGER },
                        xmax: { type: Type.INTEGER },
                      },
                      required: ['ymin', 'xmin', 'ymax', 'xmax'],
                    },
                  },
                  required: ['id', 'label', 'confidence', 'box'],
                },
              },
              qualityAssessment: {
                type: Type.OBJECT,
                properties: {
                  quality: {
                    type: Type.STRING,
                    enum: ['good', 'fair', 'poor'],
                  },
                  lighting: { type: Type.STRING },
                  sharpness: { type: Type.STRING },
                  visibility: { type: Type.STRING },
                  issue: { type: Type.STRING },
                  tips: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['quality', 'lighting', 'sharpness', 'visibility', 'tips'],
              },
              estimatedAge: { type: Type.INTEGER, nullable: true },
              ageRangeMin: { type: Type.INTEGER, nullable: true },
              ageRangeMax: { type: Type.INTEGER, nullable: true },
              confidenceLevel: {
                type: Type.STRING,
                enum: ['high', 'moderate', 'low'],
              },
              uncertaintyNote: { type: Type.STRING },
              summary: { type: Type.STRING },
              visualCues: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'faceCount',
              'faces',
              'qualityAssessment',
              'estimatedAge',
              'ageRangeMin',
              'ageRangeMax',
              'confidenceLevel',
              'uncertaintyNote',
              'summary',
              'visualCues',
            ],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as Omit<AgeAnalysisResult, 'sessionId' | 'expiresAt'>;
      return parsed;
    } catch (err) {
      throw mapUpstreamError(err, 'analysis');
    }
  }

  async generateAgedPortrait(
    input: PortraitTransformInput
  ): Promise<{ imageBase64: string; mimeType: string }> {
    const ai = getGeminiClient();

    if (input.signal?.aborted) {
      throw new AIProviderError('Generation was cancelled.', 499, 'CANCELLED', true);
    }

    const direction =
      input.targetAge < input.currentEstimatedAge ? 'younger' : 'older';
    const yearDelta = Math.abs(input.targetAge - input.currentEstimatedAge);

    const ageGuidance =
      direction === 'younger'
        ? `Reimagine this exact person at approximately ${input.targetAge} years old (${yearDelta} years younger than they appear here). Preserve their exact facial bone structure, eye shape and color, nose, lips, skin tone, freckles or birthmarks, expression, pose, clothing, and background lighting. Show natural youthful facial fullness, subtle youthful skin elasticity with authentic pores (no airbrushing or plastic smoothing), and natural hair thickness and color appropriate for age ${input.targetAge}.`
        : `Reimagine this exact person at approximately ${input.targetAge} years old (${yearDelta} years older than they appear here). Preserve their exact facial identity, eye shape and color, nose, mouth, skin tone, expression, pose, clothing, and background lighting. Introduce realistic, dignified signs of natural aging appropriate for age ${input.targetAge}: authentic skin texture, natural laugh lines around the eyes and mouth, subtle facial contour maturity, and realistic silvering or graying hair/facial hair where natural. Keep the portrait completely photographic and unexaggerated—no caricature, no plastic skin, no artificial filters.`;

    const prompt = [
      'Photorealistic portrait age transformation.',
      ageGuidance,
      'Maintain natural documentary camera quality, original framing, and authentic skin texture.',
    ].join(' ');

    try {
      const response = await ai.models.generateContent({
        model: PORTRAIT_MODEL,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: input.mimeType,
                data: input.imageBase64,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: input.aspectRatio || '3:4',
          },
        },
      });

      if (input.signal?.aborted) {
        throw new AIProviderError('Generation was cancelled.', 499, 'CANCELLED', true);
      }

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          return {
            imageBase64: part.inlineData.data,
            mimeType: part.inlineData.mimeType ?? 'image/jpeg',
          };
        }
      }

      throw new AIProviderError(
        'The image model returned no portrait image for this request. Please retry.',
        502,
        'NO_IMAGE_RETURNED',
        true
      );
    } catch (err) {
      throw mapUpstreamError(err, 'portrait');
    }
  }
}

export const aiProvider: AgeLensAIProvider = new GeminiAgeLensProvider();
