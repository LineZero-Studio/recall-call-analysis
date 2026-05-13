const RETRYABLE_STATUS_WAIT_SECONDS: Record<number, number> = {
  503: 10,
  507: 30,
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchWithRecallRetry(
  input: string,
  init: RequestInit,
  maxAttempts = 6,
): Promise<Response> {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const response = await fetch(input, init);
    if (![429, 503, 507].includes(response.status) || attempt === maxAttempts) {
      return response;
    }

    const retryAfter = response.headers.get("Retry-After");
    const waitSeconds = retryAfter
      ? Number.parseInt(retryAfter, 10)
      : RETRYABLE_STATUS_WAIT_SECONDS[response.status] ?? 10;
    const jitterSeconds = Math.ceil(Math.random() * 5);
    await sleep((waitSeconds + jitterSeconds) * 1000);
  }

  throw new Error(`Unable to fetch ${input} after ${maxAttempts} attempts.`);
}
