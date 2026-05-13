import { getRecallConfig } from "@/lib/recall/config";
import { fetchWithRecallRetry } from "@/lib/recall/retry";

const RECALL_BASE_URL = "https://us-west-2.recall.ai/api/v1";

type CreateBotInput = {
  meetingUrl: string;
  joinAt?: string;
  metadata?: Record<string, unknown>;
};

function recallHeaders(apiKey: string): HeadersInit {
  return {
    Authorization: apiKey,
    accept: "application/json",
    "content-type": "application/json",
  };
}

async function parseRecallResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(
      `Recall API request failed (${response.status}): ${typeof body === "string" ? body : JSON.stringify(body)}`,
    );
  }
  return body as T;
}

export async function createRecallBot(input: CreateBotInput): Promise<Record<string, unknown>> {
  const config = getRecallConfig();
  if (!config.recallApiKey) {
    throw new Error("Missing RECALL_API_KEY.");
  }

  const payload: Record<string, unknown> = {
    meeting_url: input.meetingUrl,
    bot_name: config.recallBotName,
    metadata: input.metadata ?? {},
    chat: {
      on_bot_join: {
        send_to: "everyone",
        message: config.recallConsentMessage,
        pin: true,
      },
    },
  };

  if (input.joinAt) {
    payload.join_at = input.joinAt;
  }

  const response = await fetchWithRecallRetry(`${RECALL_BASE_URL}/bot/`, {
    method: "POST",
    headers: recallHeaders(config.recallApiKey),
    body: JSON.stringify(payload),
  });

  return parseRecallResponse<Record<string, unknown>>(response);
}

export async function createAsyncTranscript(recordingId: string): Promise<Record<string, unknown>> {
  const config = getRecallConfig();
  if (!config.recallApiKey) {
    throw new Error("Missing RECALL_API_KEY.");
  }

  const response = await fetchWithRecallRetry(
    `${RECALL_BASE_URL}/recording/${encodeURIComponent(recordingId)}/create_transcript/`,
    {
      method: "POST",
      headers: recallHeaders(config.recallApiKey),
      body: JSON.stringify({
        provider: {
          recallai_async: {
            language_code: "auto",
          },
        },
        diarization: {
          use_separate_streams_when_available: true,
        },
      }),
    },
  );

  return parseRecallResponse<Record<string, unknown>>(response);
}

export async function fetchRecallTranscript(transcriptId: string): Promise<Record<string, unknown>> {
  const config = getRecallConfig();
  if (!config.recallApiKey) {
    throw new Error("Missing RECALL_API_KEY.");
  }

  const response = await fetchWithRecallRetry(
    `${RECALL_BASE_URL}/transcript/${encodeURIComponent(transcriptId)}/`,
    {
      method: "GET",
      headers: recallHeaders(config.recallApiKey),
    },
  );

  return parseRecallResponse<Record<string, unknown>>(response);
}
