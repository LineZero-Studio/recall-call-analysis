function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function findArrayByKey(value: unknown, keys: string[]): unknown[] | null {
  if (Array.isArray(value)) {
    return value;
  }
  if (!isRecord(value)) {
    return null;
  }
  for (const key of keys) {
    const candidate = value[key];
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }
  for (const nested of Object.values(value)) {
    const result = findArrayByKey(nested, keys);
    if (result) {
      return result;
    }
  }
  return null;
}

export function getTranscriptItems(payload: Record<string, unknown>): unknown[] {
  return findArrayByKey(payload, ["transcript", "utterances", "segments", "items", "data"]) ?? [];
}

export function stringifyTranscript(payload: Record<string, unknown>): string {
  const items = getTranscriptItems(payload);
  if (items.length === 0) {
    const text = payload.text ?? payload.transcript;
    return typeof text === "string" ? text : JSON.stringify(payload);
  }
  return items
    .map((item) => {
      if (!isRecord(item)) {
        return String(item);
      }
      const text = item.text ?? item.words;
      if (typeof text === "string") {
        return text;
      }
      if (Array.isArray(text)) {
        return text
          .map((word) => (isRecord(word) && typeof word.text === "string" ? word.text : ""))
          .filter(Boolean)
          .join(" ");
      }
      return "";
    })
    .filter(Boolean)
    .join("\n");
}
