import { assertRecallRouteEnabled } from "@/lib/internal-access/guard";
import { createRecallBot } from "@/lib/recall/client";
import { createBotRequestSchema } from "@/lib/recall/types";
import { createMeeting, createOrUpdateBot, updateMeetingStatus } from "@/lib/storage/repository";

export const runtime = "nodejs";

function getRecallBotId(response: Record<string, unknown>): string | null {
  const id = response.id ?? response.bot_id;
  return typeof id === "string" ? id : null;
}

export async function POST(request: Request): Promise<Response> {
  try {
    assertRecallRouteEnabled();
    const input = createBotRequestSchema.parse(await request.json());
    const meeting = await createMeeting({ meetingUrl: input.meetingUrl, title: input.meetingUrl });
    const recallBot = await createRecallBot({
      meetingUrl: input.meetingUrl,
      joinAt: input.joinAt,
      metadata: { meeting_id: meeting.id },
    });
    const recallBotId = getRecallBotId(recallBot);
    if (!recallBotId) {
      await updateMeetingStatus(meeting.id, "failed");
      return Response.json({ error: "Recall bot response did not include an id." }, { status: 502 });
    }
    const bot = await createOrUpdateBot({
      meetingId: meeting.id,
      recallBotId,
      status: "created",
      joinAt: input.joinAt ?? null,
      metadata: recallBot,
    });
    return Response.json({ ok: true, meeting, bot }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Recall bot creation error.";
    return Response.json({ error: message }, { status: 400 });
  }
}
