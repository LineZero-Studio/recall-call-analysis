import type { JsonRecord } from "@/lib/storage/types";

export type JobType =
  | "handle-bot-event"
  | "handle-recording-done"
  | "create-async-transcript"
  | "handle-recording-failed"
  | "handle-transcript-done"
  | "handle-transcript-failed"
  | "process-transcript"
  | "extract-analysis"
  | "sync-neo4j-meeting"
  | "purge-meeting";

export type EnqueueJobInput = {
  type: JobType;
  payload: JsonRecord;
  runAt?: Date;
  maxAttempts?: number;
};
