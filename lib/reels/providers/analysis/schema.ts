import { z } from 'zod';

/**
 * The report contract. This is both the JSON Schema handed to Claude via
 * `output_config.format` and — through zod — the runtime check on what comes
 * back, so a malformed response fails the job instead of reaching the report
 * page half-empty.
 */

export const structureSegmentSchema = z.object({
  section: z.enum(['hook', 'body', 'cta']),
  start_seconds: z.number(),
  end_seconds: z.number(),
  description: z.string(),
  /** What is on screen here — absent on reports written before the model saw the footage. */
  visual: z.string().optional(),
});

export const viralityFactorSchema = z.object({
  factor: z.string(),
  explanation: z.string(),
});

export const analysisSchema = z.object({
  summary: z.string(),
  hook_analysis: z.string(),
  /* Optional so that analyses written before the model saw the video still parse. */
  visual_hook: z.string().optional(),
  pacing: z.string().optional(),
  structure_breakdown: z.array(structureSegmentSchema),
  tone: z.string(),
  target_audience: z.string(),
  virality_factors: z.array(viralityFactorSchema),
  actionable_takeaways: z.array(z.string()),
});

export type StructureSegment = z.infer<typeof structureSegmentSchema>;
export type ViralityFactor = z.infer<typeof viralityFactorSchema>;
export type ReelAnalysis = z.infer<typeof analysisSchema>;

