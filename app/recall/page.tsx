import { CreateBotForm } from "@/components/recall/create-bot-form";
import { MeetingList } from "@/components/recall/meeting-list";
import { getInternalAccessNotice } from "@/lib/internal-access/guard";
import { getRecallSetupStatus } from "@/lib/recall/config";
import { listMeetings } from "@/lib/storage/repository";
import type { MeetingRow } from "@/lib/storage/types";

export const dynamic = "force-dynamic";

export default async function RecallPage() {
  const status = getRecallSetupStatus();
  let meetings: MeetingRow[] = [];
  let storageError: string | null = null;
  try {
    if (status.enabled && status.hasPostgresUrl) {
      meetings = await listMeetings();
    }
  } catch (error) {
    storageError = error instanceof Error ? error.message : "Unable to load meetings.";
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950 dark:bg-black dark:text-zinc-50">
      <div className="mx-auto max-w-5xl space-y-6">
        <header>
          <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">Recall call analysis</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Linus meeting intelligence</h1>
          <p className="mt-3 max-w-3xl text-zinc-600 dark:text-zinc-400">{getInternalAccessNotice()}</p>
        </header>

        <section className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-5 text-sm shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:grid-cols-2 lg:grid-cols-4">
          <Status label="service" value={status.enabled ? "enabled" : "disabled"} />
          <Status label="region" value={status.region} />
          <Status label="bot" value={status.botName} />
          <Status label="worker" value={status.workerEnabled ? "enabled" : "disabled"} />
          <Status label="api key" value={status.hasApiKey ? "set" : "missing"} />
          <Status label="webhook secret" value={status.hasVerificationSecret ? "set" : "missing"} />
          <Status label="postgres" value={status.hasPostgresUrl ? "set" : "missing"} />
          <Status label="neo4j" value={status.hasNeo4jPassword ? "set" : "missing"} />
        </section>

        {storageError ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
            {storageError}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <CreateBotForm />
          <MeetingList meetings={meetings} />
        </div>
      </div>
    </main>
  );
}

function Status({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-900">
      <div className="text-xs uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="mt-1 font-medium">{value}</div>
    </div>
  );
}
