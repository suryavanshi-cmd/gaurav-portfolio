import { GoogleGenAI, Type } from '@google/genai';
import { geminiApiKey, geminiModel } from '@/lib/reels/env';
import { toGeminiPart } from '@/lib/reels/providers/video';
import { describeGeminiFailure, withGeminiRetry } from '@/lib/reels/providers/gemini-retry';
import { analysisSchema } from './schema';
import {
  AnalysisError,
  SYSTEM_PROMPT,
  buildPrompt,
  type AnalysisInput,
  type AnalysisOutput,
  type AnalysisProvider,
} from './types';

/**
 * The single source of truth for the report's shape.
 *
 * There used to be a second JSON Schema for the Claude provider, and when that
 * provider went it was left behind — so adding fields here was easy to forget
 * and the model silently had nowhere to put them. One schema now; zod in
 * schema.ts validates what comes back against it.
 *
 * Gemini's responseSchema is a subset of OpenAPI 3.0 — it has no
 * `additionalProperties`, so this cannot be the same object handed to Claude.
 * `propertyOrdering` is Gemini-specific and worth setting: without it field
 * order can drift between calls, which makes cached/compared outputs noisier.
 */
const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: [
    'summary',
    'hook_analysis',
    'visual_hook',
    'pacing',
    'structure_breakdown',
    'tone',
    'target_audience',
    'virality_factors',
    'actionable_takeaways',
  ],
  propertyOrdering: [
    'summary',
    'hook_analysis',
    'visual_hook',
    'pacing',
    'structure_breakdown',
    'tone',
    'target_audience',
    'virality_factors',
    'actionable_takeaways',
  ],
  properties: {
    summary: {
      type: Type.STRING,
      description: 'Two to four sentences on what the reel is about and what it is trying to achieve.',
    },
    hook_analysis: {
      type: Type.STRING,
      description:
        'What the first three seconds SAY to stop the scroll, why it works or fails, and what it promises the viewer.',
    },
    visual_hook: {
      type: Type.STRING,
      description:
        'What the viewer SEES in the opening seconds — first frame, subject, motion, any text burned on screen — and whether it earns the next three seconds. Describe only what is actually visible.',
    },
    pacing: {
      type: Type.STRING,
      description:
        'Cut rhythm and visual energy across the reel: how often the shot changes, whether it accelerates or drags, and where attention is most likely lost.',
    },
    structure_breakdown: {
      type: Type.ARRAY,
      description:
        'The reel split into hook, body and CTA, in order, with timestamps taken from the transcript segments.',
      items: {
        type: Type.OBJECT,
        required: ['section', 'start_seconds', 'end_seconds', 'description', 'visual'],
        propertyOrdering: ['section', 'start_seconds', 'end_seconds', 'description', 'visual'],
        properties: {
          section: { type: Type.STRING, enum: ['hook', 'body', 'cta'] },
          start_seconds: { type: Type.NUMBER, description: 'Start of this section in seconds.' },
          end_seconds: { type: Type.NUMBER, description: 'End of this section in seconds.' },
          description: { type: Type.STRING, description: 'What is said here and why it is placed here.' },
          visual: { type: Type.STRING, description: 'What is shown here — shot type, movement, on-screen text.' },
        },
      },
    },
    tone: {
      type: Type.STRING,
      description: 'The voice and register of the delivery, in a short phrase plus a sentence of justification.',
    },
    target_audience: {
      type: Type.STRING,
      description: 'Who this is for, specifically — the viewer it is written to reach.',
    },
    virality_factors: {
      type: Type.ARRAY,
      description: 'Concrete things helping or hurting this reel spread. Specific to this reel, not generic advice.',
      items: {
        type: Type.OBJECT,
        required: ['factor', 'explanation'],
        propertyOrdering: ['factor', 'explanation'],
        properties: {
          factor: { type: Type.STRING, description: 'Short name for the factor.' },
          explanation: {
            type: Type.STRING,
            description: 'Why it matters here, referencing the transcript or metrics.',
          },
        },
      },
    },
    actionable_takeaways: {
      type: Type.ARRAY,
      description: 'Specific changes the creator could make next time. Each one a single imperative sentence.',
      items: { type: Type.STRING },
    },
  },
};

/**
 * Gemini analysis provider.
 *
 * Same contract as the Claude one: the response is schema-constrained on the
 * way out and zod-validated on the way in, so whichever provider produced a
 * report, the database sees the same shape or the job fails.
 */
export class GeminiAnalysisProvider implements AnalysisProvider {
  readonly name = 'gemini';

  isConfigured(): boolean {
    return Boolean(geminiApiKey);
  }

  async analyse(input: AnalysisInput): Promise<AnalysisOutput> {
    if (!geminiApiKey) {
      throw new AnalysisError('GEMINI_API_KEY is not set — the analysis step cannot run.');
    }

    const ai = new GoogleGenAI({ apiKey: geminiApiKey });

    // The video goes in the same turn as the prompt, so the model is looking at
    // the footage while it reads the transcript rather than after it.
    const videoPart = input.video ? await toGeminiPart(ai, input.video) : null;
    const parts = videoPart
      ? [videoPart, { text: buildPrompt(input) }]
      : [{ text: buildPrompt(input) }];

    const response = await withGeminiRetry(
      () =>
        ai.models.generateContent({
          model: geminiModel,
          contents: [{ role: 'user', parts }],
          config: {
            systemInstruction: SYSTEM_PROMPT,
            responseMimeType: 'application/json',
            responseSchema: RESPONSE_SCHEMA,
          },
        }),
      {
        label: 'gemini:analyse',
        onFatal: (message, cause) =>
          new AnalysisError(`the Gemini request was rejected: ${message}`, cause),
        onExhausted: (message, cause) =>
          new AnalysisError(describeGeminiFailure(message, geminiModel), cause),
      },
    );

    const text = (response.text ?? '').trim();
    if (!text) {
      // A blocked prompt comes back as a finishReason rather than an exception.
      const reason = response.candidates?.[0]?.finishReason;
      throw new AnalysisError(
        reason && reason !== 'STOP'
          ? `Gemini stopped early (${reason}) and returned nothing`
          : 'Gemini returned an empty response',
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new AnalysisError('Gemini returned output that was not valid JSON', error);
    }

    const result = analysisSchema.safeParse(parsed);
    if (!result.success) {
      throw new AnalysisError(`the analysis did not match the expected shape: ${result.error.message}`);
    }

    return {
      analysis: result.data,
      modelVersion: response.modelVersion ?? geminiModel,
      raw: parsed,
    };
  }
}
