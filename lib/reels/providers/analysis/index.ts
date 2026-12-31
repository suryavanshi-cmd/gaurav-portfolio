import { GeminiAnalysisProvider } from './gemini';
import { AnalysisError, type AnalysisInput, type AnalysisOutput, type AnalysisProvider } from './types';

export * from './schema';
export * from './types';

/*
  Gemini is the only analysis provider in this build.

  A Claude provider existed while this was a standalone Vercel app and was
  dropped on the move into the portfolio: it runs on Cloudflare Workers now,
  where every unused dependency is bundle weight against the Worker's size
  limit, and @anthropic-ai/sdk is not small. The interface below is unchanged,
  so re-adding it is a file and one line in this list — see git history for the
  original.
*/
export function getAnalysisProvider(): AnalysisProvider | null {
  const provider = new GeminiAnalysisProvider();
  return provider.isConfigured() ? provider : null;
}

export async function analyseReel(input: AnalysisInput): Promise<AnalysisOutput> {
  const provider = getAnalysisProvider();
  if (!provider) {
    throw new AnalysisError('no analysis provider is configured — set GEMINI_API_KEY');
  }
  return provider.analyse(input);
}
