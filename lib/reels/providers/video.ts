import { GoogleGenAI, createPartFromUri, type Part } from '@google/genai';

/**
 * The reel's bytes, fetched once per job and handed to both Gemini calls —
 * transcription and analysis. Downloading twice would double the time and the
 * bandwidth for no gain.
 */
export type VideoBytes = { bytes: Uint8Array; mimeType: string };

export async function fetchVideo(signedUrl: string): Promise<VideoBytes> {
  const response = await fetch(signedUrl);
  if (!response.ok) {
    throw new Error(`could not read the stored video (${response.status})`);
  }
  return {
    bytes: new Uint8Array(await response.arrayBuffer()),
    mimeType: response.headers.get('content-type')?.split(';')[0] || 'video/mp4',
  };
}

/*
  Inline data counts against the request body and is base64, so it costs about
  4/3 of the file in memory on top of the bytes themselves. A Worker has 128MB,
  so anything sizeable goes through the Files API instead, which takes the
  upload separately and is referenced by URI.
*/
const INLINE_LIMIT_BYTES = 15 * 1024 * 1024;

export async function toGeminiPart(ai: GoogleGenAI, video: VideoBytes): Promise<Part> {
  if (video.bytes.byteLength <= INLINE_LIMIT_BYTES) {
    return { inlineData: { mimeType: video.mimeType, data: Buffer.from(video.bytes).toString('base64') } };
  }

  const uploaded = await ai.files.upload({
    file: new Blob([video.bytes as BlobPart], { type: video.mimeType }),
    config: { mimeType: video.mimeType },
  });
  if (!uploaded.name) throw new Error('the Gemini upload returned no file handle');

  // A video is not readable the instant it uploads; it has to finish processing.
  const deadline = Date.now() + 5 * 60 * 1000;
  while (Date.now() < deadline) {
    const file = await ai.files.get({ name: uploaded.name });
    if (file.state === 'ACTIVE') {
      if (!file.uri) throw new Error('the uploaded video has no URI');
      return createPartFromUri(file.uri, file.mimeType ?? video.mimeType);
    }
    if (file.state === 'FAILED') {
      throw new Error(`Gemini could not process the video: ${file.error?.message ?? 'unknown'}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error('the video was still processing after 5 minutes');
}
