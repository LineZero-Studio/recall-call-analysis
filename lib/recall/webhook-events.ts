import type { RecallWebhookPayload } from "@/lib/recall/types";
import type { JobType } from "@/lib/jobs/types";

export function jobTypeForRecallEvent(payload: RecallWebhookPayload): JobType | null {
  if (payload.event.startsWith("bot.")) {
    return "handle-bot-event";
  }

  switch (payload.event) {
    case "recording.done":
      return "handle-recording-done";
    case "recording.failed":
      return "handle-recording-failed";
    case "transcript.done":
      return "handle-transcript-done";
    case "transcript.failed":
      return "handle-transcript-failed";
    default:
      return null;
  }
}

export function getRecallEventSourceId(payload: RecallWebhookPayload, rawBody: string): string {
  const data = payload.data ?? {};
  const id = data.id ?? data.event_id ?? data.code;
  if (typeof id === "string" && id.length > 0) {
    return `${payload.event}:${id}`;
  }
  return `${payload.event}:${Buffer.from(rawBody).toString("base64url").slice(0, 48)}`;
}
