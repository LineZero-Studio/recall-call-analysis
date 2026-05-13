"use client";

import { useState, useTransition } from "react";

export function PurgeMeetingControl({ meetingId }: { meetingId: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function purge() {
    if (!window.confirm("Purge this meeting from Postgres and Neo4j?")) {
      return;
    }
    startTransition(async () => {
      const response = await fetch(`/api/recall/meetings/${meetingId}`, { method: "DELETE" });
      const body = (await response.json()) as { error?: string; job_id?: string };
      setMessage(response.ok ? `Purge queued: ${body.job_id}` : body.error ?? "Unable to queue purge.");
    });
  }

  return (
    <section className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-950 shadow-sm dark:border-red-900 dark:bg-red-950 dark:text-red-50">
      <h2 className="text-lg font-semibold">Purge meeting</h2>
      <p className="mt-1 text-sm opacity-80">Queues deletion from Postgres and Neo4j. This should only be used intentionally.</p>
      <button
        type="button"
        onClick={purge}
        disabled={isPending}
        className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {isPending ? "Queueing..." : "Queue purge"}
      </button>
      {message ? <p className="mt-3 text-sm">{message}</p> : null}
    </section>
  );
}
