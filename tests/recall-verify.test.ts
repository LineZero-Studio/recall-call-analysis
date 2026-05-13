import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyRecallRequest } from "@/lib/recall/verify";

function sign(secret: string, id: string, timestamp: string, payload: string): string {
  const key = Buffer.from(secret.slice("whsec_".length), "base64");
  const signature = crypto.createHmac("sha256", key).update(`${id}.${timestamp}.${payload}`).digest("base64");
  return `v1,${signature}`;
}

describe("verifyRecallRequest", () => {
  it("accepts a valid Recall signature", () => {
    const secret = `whsec_${Buffer.from("test-secret").toString("base64")}`;
    const payload = JSON.stringify({ event: "recording.done" });
    const id = "msg_test";
    const timestamp = "1731705121";
    const headers = new Headers({
      "webhook-id": id,
      "webhook-timestamp": timestamp,
      "webhook-signature": sign(secret, id, timestamp, payload),
    });

    expect(verifyRecallRequest({ secret, headers, payload })).toBe(true);
  });

  it("rejects an invalid Recall signature", () => {
    const secret = `whsec_${Buffer.from("test-secret").toString("base64")}`;
    const headers = new Headers({
      "webhook-id": "msg_test",
      "webhook-timestamp": "1731705121",
      "webhook-signature": "v1,bad",
    });

    expect(verifyRecallRequest({ secret, headers, payload: "{}" })).toBe(false);
  });
});
