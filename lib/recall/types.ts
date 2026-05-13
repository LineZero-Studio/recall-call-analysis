import { z } from "zod";

export const createBotRequestSchema = z.object({
  meetingUrl: z.string().url(),
  joinAt: z.string().datetime().optional(),
});

export type CreateBotRequest = z.infer<typeof createBotRequestSchema>;

export const recallWebhookSchema = z.object({
  event: z.string(),
  data: z.record(z.string(), z.unknown()).optional(),
});

export type RecallWebhookPayload = z.infer<typeof recallWebhookSchema>;

export type RecallLifecycleStatus =
  | "created"
  | "bot_joining"
  | "bot_in_call"
  | "recording_done"
  | "recording_failed"
  | "transcript_requested"
  | "transcript_done"
  | "transcript_failed"
  | "processing"
  | "analyzed"
  | "failed"
  | "purged";
