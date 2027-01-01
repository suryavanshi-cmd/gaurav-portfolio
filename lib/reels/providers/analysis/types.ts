import { formatCount, formatTimecode } from '@/lib/reels/utils';
import type { TranscriptSegment } from '@/lib/reels/providers/transcription';
import type { VideoBytes } from '@/lib/reels/providers/video';
import type { ReelAnalysis } from './schema';

export class AnalysisError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = 'AnalysisError';
  }
}

export type AnalysisInput = {
  /**
   * The reel itself. Without it the model is reading a transcript and guessing
   * at everything visual, which for short-form video is most of what matters.
   */
  video?: VideoBytes;
  transcript: string;
  segments: TranscriptSegment[];
  caption: string | null;
  authorHandle: string | null;
  likeCount: number | null;
  commentCount: number | null;
  viewCount: number | null;
  durationSeconds: number | null;
};

export type AnalysisOutput = {
  analysis: ReelAnalysis;
  modelVersion: string;
  raw: unknown;
};

export interface AnalysisProvider {
  readonly name: string;
  isConfigured(): boolean;
  analyse(input: AnalysisInput): Promise<AnalysisOutput>;
}

/**
 * Shared by every provider — the instructions are about how to read a reel, not
 * about any one model's quirks, so swapping providers doesn't change what the
 * report is asked to contain.
 */
export const SYSTEM_PROMPT = `You analyse short-form vertical video for creators who want to understand why a reel worked, or why it didn't.

You are given the video itself, a transcript with timestamps, and — when they are available — the caption and the engagement numbers. Watch the video; do not work from the transcript alone. Ground every claim in that material:

- Quote or paraphrase the actual words when you describe the spoken hook, and describe what is actually on screen when you describe the visual one.
- Take section timestamps from the transcript segments rather than estimating them.
- Judge pacing from the cuts you can see, not from how much text the transcript has.
- Read on-screen text where it appears: in short-form it often carries the hook while the audio does something else.
- When engagement numbers are present, read them in proportion to each other (a high view count with few comments says something different from the reverse). When they are absent, say nothing about reach.
- Be specific and be willing to be critical. "Strong hook" is worthless; "the first frame is a mid-shot of a face with no text, so there is nothing to read while the first line lands" is useful.
- Describe only what is actually in the video. Do not invent shots, text or people that are not there. If the footage is a static background with no visual content, say so plainly — that is itself a finding.`;

export function buildPrompt(input: AnalysisInput): string {
  const parts: string[] = [];

  const facts: string[] = [];
  if (input.authorHandle) facts.push(`Creator: @${input.authorHandle}`);
  if (input.durationSeconds) facts.push(`Duration: ${formatTimecode(input.durationSeconds)}`);
  if (input.viewCount != null) facts.push(`Views: ${formatCount(input.viewCount)}`);
  if (input.likeCount != null) facts.push(`Likes: ${formatCount(input.likeCount)}`);
  if (input.commentCount != null) facts.push(`Comments: ${formatCount(input.commentCount)}`);

  parts.push(
    facts.length
      ? `Reel metadata:\n${facts.join('\n')}`
      : 'Reel metadata: none available (this reel was uploaded directly, so there are no engagement numbers).',
  );

  parts.push(input.caption ? `Caption:\n${input.caption}` : 'Caption: not available.');

  parts.push(
    input.segments.length
      ? `Transcript with timestamps:\n${input.segments
          .map((segment) => `[${formatTimecode(segment.start)}–${formatTimecode(segment.end)}] ${segment.text}`)
          .join('\n')}`
      : `Transcript:\n${input.transcript}`,
  );

  parts.push(
    input.video
      ? 'The video is attached. Watch it, read it against the transcript above, and return the structured report.'
      : 'No video is attached for this reel, so leave the visual fields brief and say what is missing rather than guessing.',
  );

  return parts.join('\n\n');
}
