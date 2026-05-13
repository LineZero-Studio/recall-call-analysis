import type { ExtractedAnalysis, NormalizedSpeakerTurn } from "@/lib/call-analysis/types";

const URL_PATTERN = /https?:\/\/[^\s)]+/g;

function sentence(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function truncate(text: string, length = 180): string {
  const clean = sentence(text);
  return clean.length > length ? `${clean.slice(0, length - 1)}...` : clean;
}

export function extractPostMeetingAnalysis(turns: NormalizedSpeakerTurn[]): ExtractedAnalysis {
  const entities: ExtractedAnalysis["entities"] = [];
  const fullText = turns.map((turn) => turn.text).join("\n");

  if (fullText.trim()) {
    entities.push({
      type: "meeting_summary",
      title: "Meeting summary",
      summary: truncate(fullText, 500),
      confidence: 0.5,
      payload: { extraction_method: "deterministic_scaffold" },
    });
  }

  for (const turn of turns) {
    entities.push({
      type: "turn_summary",
      title: `${turn.speaker.name ?? "Unknown speaker"} turn ${turn.ordinal + 1}`,
      summary: truncate(turn.text),
      confidence: 0.55,
      payload: { extraction_method: "deterministic_scaffold" },
      evidenceTurnOrdinal: turn.ordinal,
    });

    const lower = turn.text.toLowerCase();
    if (turn.text.includes("?")) {
      entities.push({
        type: "question",
        title: truncate(turn.text, 100),
        summary: truncate(turn.text),
        confidence: 0.7,
        evidenceTurnOrdinal: turn.ordinal,
      });
    }
    if (lower.includes("we decided") || lower.includes("decision") || lower.includes("let's do")) {
      entities.push({
        type: "decision",
        title: truncate(turn.text, 100),
        summary: truncate(turn.text),
        status: "inferred",
        confidence: 0.65,
        evidenceTurnOrdinal: turn.ordinal,
      });
    }
    if (lower.includes("todo") || lower.includes("action item") || lower.includes("follow up") || lower.includes("we need to")) {
      entities.push({
        type: "task",
        title: truncate(turn.text, 100),
        summary: truncate(turn.text),
        status: "open",
        confidence: 0.6,
        evidenceTurnOrdinal: turn.ordinal,
      });
    }
    if (lower.includes("assume") || lower.includes("assumption")) {
      entities.push({
        type: "assumption",
        title: truncate(turn.text, 100),
        summary: truncate(turn.text),
        confidence: 0.6,
        evidenceTurnOrdinal: turn.ordinal,
      });
    }
    if (lower.includes("risk") || lower.includes("blocker") || lower.includes("concern")) {
      entities.push({
        type: "risk",
        title: truncate(turn.text, 100),
        summary: truncate(turn.text),
        confidence: 0.6,
        evidenceTurnOrdinal: turn.ordinal,
      });
    }

    for (const url of turn.text.match(URL_PATTERN) ?? []) {
      entities.push({
        type: "artifact",
        title: url,
        summary: `Referenced URL: ${url}`,
        confidence: 0.95,
        payload: { url },
        evidenceTurnOrdinal: turn.ordinal,
      });
    }
  }

  return { entities };
}
