import { getInternalAccessNotice } from "@/lib/internal-access/guard";
import { getRecallSetupStatus } from "@/lib/recall/config";

export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  return Response.json({
    ok: true,
    recall: getRecallSetupStatus(),
    internal_access: getInternalAccessNotice(),
  });
}
