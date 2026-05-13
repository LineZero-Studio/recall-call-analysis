import { assertRecallRouteEnabled } from "@/lib/internal-access/guard";
import { getMeetingDetail } from "@/lib/storage/repository";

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
    return Response.json({
      ok: true,
      meeting: detail.meeting,
      analysis_entities: detail.analysisEntities,
      evidence_spans: detail.evidenceSpans,
      analysis_edges: detail.analysisEdges,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to fetch analysis.";
    return Response.json({ error: message }, { status: 400 });
  }
}
