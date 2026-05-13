import { describe, expect, it } from "vitest";
import { normalizeSpeakerTurns } from "@/lib/call-analysis/speaker-turns";

describe("normalizeSpeakerTurns", () => {
  it("normalizes Recall-style transcript data", () => {
    const turns = normalizeSpeakerTurns({
      transcript: [
        {
          participant: { id: 1, name: "Ada", email: "ada@example.com" },
          words: [
            { text: "We", start_timestamp: { relative: 1 } },
            { text: "decided", end_timestamp: { relative: 2 } },
          ],
        },
      ],
    });

    expect(turns).toHaveLength(1);
    expect(turns[0].speaker.name).toBe("Ada");
    expect(turns[0].speaker.recallParticipantId).toBe("1");
    expect(turns[0].text).toBe("We decided");
    expect(turns[0].startTime).toBe(1);
    expect(turns[0].endTime).toBe(2);
  });
});
