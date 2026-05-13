import { assertRecallRouteEnabled } from "@/lib/internal-access/guard";
import { listMeetings } from "@/lib/storage/repository";

export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  try {
    assertRecallRouteEnabled();
    return Response.json({ ok: true, meetings: await listMeetings() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to list meetings.";
    return Response.json({ error: message }, { status: 400 });
  }
}
