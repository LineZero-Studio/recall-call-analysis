import { getRecallConfig } from "@/lib/recall/config";
import { recallWebhookSchema } from "@/lib/recall/types";
import { verifyRecallRequest } from "@/lib/recall/verify";
import { getRecallEventSourceId, jobTypeForRecallEvent } from "@/lib/recall/webhook-events";
import { enqueueJob, persistWebhookEvent } from "@/lib/storage/repository";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  const config = getRecallConfig();
  const rawBody = await request.text();

  if (
    !verifyRecallRequest({
      secret: config.recallWorkspaceVerificationSecret,
      headers: request.headers,
      payload: rawBody,
    })
  ) {
    return Response.json({ error: "Invalid Recall signature." }, { status: 401 });
  }

  try {
    const payload = recallWebhookSchema.parse(JSON.parse(rawBody));
    const sourceId = getRecallEventSourceId(payload, rawBody);
    const event = await persistWebhookEvent({
      eventType: payload.event,
      sourceId,
      payload,
    });
    const jobType = jobTypeForRecallEvent(payload);
    if (jobType && event.inserted) {
      await enqueueJob({ type: jobType, payload });
    }
    return Response.json({ ok: true, event_id: event.id, enqueued: Boolean(jobType && event.inserted) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Recall webhook error.";
    return Response.json({ error: message }, { status: 400 });
  }
}
