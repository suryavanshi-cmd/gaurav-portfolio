import type { VideoBytes } from '@/lib/reels/providers/video';

export type TranscriptSegment = {
  start: number;
  end: number;
  text: string;
};

export type TranscriptionResult = {
  fullText: string;
  segments: TranscriptSegment[];
  language: string | null;
  durationSeconds: number | null;
};


export class TranscriptionError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = 'TranscriptionError';
  }
}

export interface TranscriptionProvider {
  readonly name: string;
  isConfigured(): boolean;
  /**
   * `videoUrl` is a short-lived signed URL to the file in Supabase Storage.
   * `video` is the same file already in memory — the pipeline fetches it once
   * and shares it with the analysis step. AssemblyAI wants the URL (it fetches
   * the file itself); Gemini wants the bytes.
   */
  transcribe(videoUrl: string, video: VideoBytes): Promise<TranscriptionResult>;
}
