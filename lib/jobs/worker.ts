import { getRecallConfig } from "@/lib/recall/config";
import { claimNextJob, completeJob, failJob } from "@/lib/storage/repository";
import { handleJob } from "@/lib/jobs/handlers";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runWorkerLoop(options: { once?: boolean; workerId?: string } = {}): Promise<void> {
  const config = getRecallConfig();
  const workerId = options.workerId ?? `worker-${process.pid}`;

  do {
    const job = await claimNextJob(workerId);
    if (!job) {
      if (options.once) return;
      await sleep(config.jobPollIntervalMs);
      continue;
    }
    try {
      await handleJob(job);
      await completeJob(job.id);
    } catch (error) {
      await failJob(job, error);
    }
  } while (!options.once);
}
