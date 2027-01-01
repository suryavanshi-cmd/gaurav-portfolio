import { GoogleGenAI, Type } from '@google/genai';
import { geminiApiKey, geminiTranscriptionModel } from '@/lib/reels/env';
import { toGeminiPart, type VideoBytes } from '@/lib/reels/providers/video';
import { describeGeminiFailure, withGeminiRetry } from '@/lib/reels/providers/gemini-retry';
import {
  TranscriptionError,
  type TranscriptionProvider,
  type TranscriptionResult,
  type TranscriptSegment,
} from './types';

/**
 * Gemini reads the .mp4 directly — video in, timestamped text out — so this
 * path needs no ffmpeg, no audio extraction, and no second vendor. Unlike the
 * local worker it runs inside the request, which is what makes it the one
 * transcription option that works on Vercel.
 *
 * Note it is a general model, not `gemini-*-transcribe`: the dedicated
 * transcription models reject video ("image input modality is not enabled"),
 * because they take audio only, and extracting that audio is exactly the
 * ffmpeg dependency this avoids.
 */
export class GeminiTranscriptionProvider implements TranscriptionProvider {
  readonly name = 'gemini';

  isConfigured(): boolean {
    return Boolean(geminiApiKey);
  }

  async transcribe(_videoUrl: string, video: VideoBytes): Promise<TranscriptionResult> {
    if (!geminiApiKey) throw new TranscriptionError('GEMINI_API_KEY is not set.');

    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
    const part = await toGeminiPart(ai, video);

    const result = await withGeminiRetry(
      () =>
        ai.models.generateContent({
          model: geminiTranscriptionModel,
          contents: [{ role: 'user', parts: [part, { text: PROMPT }] }],
          config: { responseMimeType: 'application/json', responseSchema: RESPONSE_SCHEMA },
        }),
      {
        label: 'gemini:transcribe',
        onFatal: (message, cause) =>
          new TranscriptionError(`the Gemini request was rejected: ${message}`, cause),
        onExhausted: (message, cause) =>
          new TranscriptionError(describeGeminiFailure(message, geminiTranscriptionModel), cause),
      },
    );

    const text = (result.text ?? '').trim();
    if (!text) throw new TranscriptionError('Gemini returned nothing for this video');

    let parsed: { language?: string | null; segments?: TranscriptSegment[] };
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new TranscriptionError('Gemini returned a transcript that was not valid JSON', error);
    }

    const segments = (parsed.segments ?? []).filter(
      (segment) => typeof segment?.text === 'string' && segment.text.trim().length > 0,
    );

    if (!segments.length) {
      throw new TranscriptionError(
        'no speech was detected in this video — a reel with no spoken words cannot be analysed yet',
      );
    }

    return {
      fullText: segments.map((segment) => segment.text.trim()).join(' '),
      segments,
      language: parsed.language ?? null,
      // The transcript's own last timestamp is a better duration than anything
      // we could infer here without decoding the container.
      durationSeconds: segments[segments.length - 1]?.end ?? null,
    };
  }

}


const PROMPT = `Transcribe the speech in this video verbatim.

Split it into sentence-level segments in order, each with accurate start and end times in seconds. Report the spoken language as a short code such as "en" or "hi".

Transcribe only what is actually said. Do not summarise, translate, describe the visuals, or add commentary. If nobody speaks, return an empty segment list.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: ['language', 'segments'],
  propertyOrdering: ['language', 'segments'],
  properties: {
    language: { type: Type.STRING, description: 'Short code for the spoken language, e.g. "en".' },
    segments: {
      type: Type.ARRAY,
      description: 'Sentence-level segments in chronological order.',
      items: {
        type: Type.OBJECT,
        required: ['start', 'end', 'text'],
        propertyOrdering: ['start', 'end', 'text'],
        properties: {
          start: { type: Type.NUMBER, description: 'Start time in seconds.' },
          end: { type: Type.NUMBER, description: 'End time in seconds.' },
          text: { type: Type.STRING, description: 'What is said in this segment, verbatim.' },
        },
      },
    },
  },
};
