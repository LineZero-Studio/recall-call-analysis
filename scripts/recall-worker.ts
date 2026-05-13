import { getRecallConfig } from "@/lib/recall/config";
import { runWorkerLoop } from "@/lib/jobs/worker";

async function main() {
  const config = getRecallConfig();
  if (!config.workerEnabled) {
    console.log("Worker disabled. Set WORKER_ENABLED=true to run Recall jobs.");
    return;
  }
  console.log(`Starting Recall worker for region ${config.recallRegion}.`);
  await runWorkerLoop();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
