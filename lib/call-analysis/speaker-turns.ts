import { getTranscriptItems } from "@/lib/call-analysis/transcript";
import type { NormalizedSpeakerTurn } from "@/lib/call-analysis/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function textFromWords(words: unknown): string {
  if (!Array.isArray(words)) {
    return "";
  }
  return words
    .map((word) => {
      if (isRecord(word) && typeof word.text === "string") {
        return word.text;
      }
      return "";
    })
    .filter(Boolean)
    .join(" ")
    .trim();
}

function numberFromTimestamp(value: unknown): number | null {
  if (typeof value === "number") {
    return value;
  }
  if (isRecord(value) && typeof value.relative === "number") {
    return value.relative;
  }
  return null;
}

function participantFromItem(item: Record<string, unknown>) {
  const participant = isRecord(item.participant)
    ? item.participant
    : isRecord(item.speaker)
      ? item.speaker
      : {};
  return {
    recallParticipantId:
      typeof participant.id === "string"
        ? participant.id
        : typeof participant.id === "number"
          ? String(participant.id)
          : null,
    name:
      typeof participant.name === "string"
        ? participant.name
        : typeof participant.display_name === "string"
          ? participant.display_name
          : "Unknown speaker",
    email: typeof participant.email === "string" ? participant.email : null,
    metadata: participant,
  };
}

export function normalizeSpeakerTurns(payload: Record<string, unknown>): NormalizedSpeakerTurn[] {
  const items = getTranscriptItems(payload);
  return items
    .map((raw, index): NormalizedSpeakerTurn | null => {
      if (!isRecord(raw)) {
        const text = String(raw).trim();
        return text
          ? {
              speaker: { name: "Unknown speaker" },
              text,
              ordinal: index,
              sourcePayload: { raw },
            }
          : null;
      }

      const words = raw.words;
      const text =
        (typeof raw.text === "string" ? raw.text : null) ??
        textFromWords(words) ??
        (typeof raw.transcript === "string" ? raw.transcript : "");
      const trimmed = text.trim();
      if (!trimmed) {
        return null;
      }

      let startTime = numberFromTimestamp(raw.start_timestamp ?? raw.start_time ?? raw.start);
      let endTime = numberFromTimestamp(raw.end_timestamp ?? raw.end_time ?? raw.end);
      if (Array.isArray(words) && words.length > 0) {
        const first = words[0];
        const last = words.at(-1);
        if (isRecord(first)) {
          startTime ??= numberFromTimestamp(first.start_timestamp ?? first.start_time ?? first.start);
        }
        if (isRecord(last)) {
          endTime ??= numberFromTimestamp(last.end_timestamp ?? last.end_time ?? last.end);
        }
      }

      return {
        speaker: participantFromItem(raw),
        startTime,
        endTime,
        text: trimmed,
        ordinal: index,
        sourcePayload: raw,
      };
    })
    .filter((turn): turn is NormalizedSpeakerTurn => Boolean(turn));
}
