import crypto from "node:crypto";

type VerifyRecallRequestInput = {
  secret: string;
  headers: Headers;
  payload: string | null;
};

function getHeader(headers: Headers, name: string): string | null {
  return headers.get(name) ?? headers.get(name.toLowerCase());
}

export function verifyRecallRequest({
  secret,
  headers,
  payload,
}: VerifyRecallRequestInput): boolean {
  const msgId = getHeader(headers, "webhook-id") ?? getHeader(headers, "svix-id");
  const msgTimestamp =
    getHeader(headers, "webhook-timestamp") ?? getHeader(headers, "svix-timestamp");
  const msgSignature =
    getHeader(headers, "webhook-signature") ?? getHeader(headers, "svix-signature");

  if (!secret || !secret.startsWith("whsec_") || !msgId || !msgTimestamp || !msgSignature) {
    return false;
  }

  const key = Buffer.from(secret.slice("whsec_".length), "base64");
  const signedPayload = `${msgId}.${msgTimestamp}.${payload ?? ""}`;
  const expectedSignature = crypto
    .createHmac("sha256", key)
    .update(signedPayload)
    .digest("base64");
  const expected = Buffer.from(expectedSignature, "base64");

  for (const versionedSignature of msgSignature.split(" ")) {
    const [version, signature] = versionedSignature.split(",");
    if (version !== "v1" || !signature) {
      continue;
    }
    const actual = Buffer.from(signature, "base64");
    if (actual.length === expected.length && crypto.timingSafeEqual(actual, expected)) {
      return true;
    }
  }

  return false;
}
