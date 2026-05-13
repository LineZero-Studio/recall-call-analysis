import { describe, expect, it } from "vitest";
import { extractPostMeetingAnalysis } from "@/lib/call-analysis/extraction";

describe("extractPostMeetingAnalysis", () => {
  it("creates deterministic scaffold entities", () => {
    const result = extractPostMeetingAnalysis([
      {
        speaker: { name: "Grace" },
        ordinal: 0,
        text: "We decided to use Postgres. Follow up with the migration plan?",
      },
    ]);

    expect(result.entities.some((entity) => entity.type === "meeting_summary")).toBe(true);
    expect(result.entities.some((entity) => entity.type === "decision")).toBe(true);
    expect(result.entities.some((entity) => entity.type === "question")).toBe(true);
    expect(result.entities.some((entity) => entity.type === "task")).toBe(true);
  });
});
