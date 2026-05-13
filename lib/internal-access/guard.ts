import { getRecallConfig } from "@/lib/recall/config";

export function assertRecallRouteEnabled(): void {
  const config = getRecallConfig();
  if (!config.recallServiceEnabled) {
    throw new Error("Recall service is disabled.");
  }
}

export function getInternalAccessNotice(): string {
  return "Deploy /recall and /api/recall/bots behind reverse-proxy basic auth. Keep /api/recall/webhooks public and Recall-signature verified.";
}
