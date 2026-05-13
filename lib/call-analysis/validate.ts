import { z } from "zod";

export const extractedAnalysisEntitySchema = z.object({
  type: z.enum([
    "turn_summary",
    "meeting_summary",
    "assumption",
    "claim",
    "decision",
    "task",
    "question",
    "answer",
    "risk",
    "artifact",
  ]),
  title: z.string().min(1),
  summary: z.string().min(1),
  status: z.string().optional(),
  confidence: z.number().min(0).max(1).nullable().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  evidenceTurnOrdinal: z.number().int().nonnegative().optional(),
});

export const extractedAnalysisSchema = z.object({
  entities: z.array(extractedAnalysisEntitySchema),
});
