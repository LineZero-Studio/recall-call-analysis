import { z } from "zod";

export const normalizedSpeakerTurnSchema = z.object({
  speaker: z.object({
    recallParticipantId: z.string().nullable().optional(),
    name: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  }),
  startTime: z.number().nullable().optional(),
  endTime: z.number().nullable().optional(),
  text: z.string().min(1),
  ordinal: z.number().int().nonnegative(),
  sourcePayload: z.record(z.string(), z.unknown()).optional(),
});

export type NormalizedSpeakerTurn = z.infer<typeof normalizedSpeakerTurnSchema>;

export type ExtractedAnalysis = {
  entities: {
    type:
      | "turn_summary"
      | "meeting_summary"
      | "assumption"
      | "claim"
      | "decision"
      | "task"
      | "question"
      | "answer"
      | "risk"
      | "artifact";
    title: string;
    summary: string;
    status?: string;
    confidence?: number | null;
    payload?: Record<string, unknown>;
    evidenceTurnOrdinal?: number;
  }[];
};
