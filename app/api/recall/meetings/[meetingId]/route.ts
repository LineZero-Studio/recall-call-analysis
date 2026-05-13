import { assertRecallRouteEnabled } from "@/lib/internal-access/guard";
import { enqueueJob, getMeetingDetail } from "@/lib/storage/repository";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ meetingId: string }> },
): Promise<Response> {
  try {
    assertRecallRouteEnabled();
    const { meetingId } = await params;
    const detail = await getMeetingDetail(meetingId);
    if (!detail) {
      return Response.json({ error: "Meeting not found." }, { status: 404 });
    }
    return Response.json({ ok: true, detail });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to fetch meeting.";
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ meetingId: string }> },
): Promise<Response> {
  try {
    assertRecallRouteEnabled();
    const { meetingId } = await params;
    const job = await enqueueJob({ type: "purge-meeting", payload: { meetingId } });
    return Response.json({ ok: true, job_id: job.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to purge meeting.";
    return Response.json({ error: message }, { status: 400 });
  }
}
