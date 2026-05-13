import { afterEach, describe, expect, it } from "vitest";
import { getRecallConfig } from "@/lib/recall/config";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("getRecallConfig", () => {
  it("uses safe defaults", () => {
    delete process.env.RECALL_SERVICE_ENABLED;
    delete process.env.RECALL_REGION;

    const config = getRecallConfig();

    expect(config.recallServiceEnabled).toBe(false);
    expect(config.recallRegion).toBe("us-west-2");
    expect(config.recallBotName).toBe("Linus");
    expect(config.recallLogRawPayloads).toBe(false);
  });
});
