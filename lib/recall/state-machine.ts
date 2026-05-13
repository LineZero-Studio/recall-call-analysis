import type { RecallLifecycleStatus } from "@/lib/recall/types";

export function statusForRecallEvent(event: string): RecallLifecycleStatus | null {
  if (event === "recording.done") {
    return "recording_done";
  }
  if (event === "recording.failed") {
    return "recording_failed";
  }
  if (event === "transcript.done") {
    return "transcript_done";
  }
  if (event === "transcript.failed") {
    return "transcript_failed";
  }
  if (event === "bot.joining_call" || event === "bot.in_waiting_room") {
    return "bot_joining";
  }
  if (event.startsWith("bot.in_call")) {
    return "bot_in_call";
  }
  if (event === "bot.fatal") {
    return "failed";
  }
  return null;
}
