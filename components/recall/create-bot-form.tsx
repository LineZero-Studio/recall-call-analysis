"use client";

import { useState, useTransition } from "react";

export function CreateBotForm() {
  const [meetingUrl, setMeetingUrl] = useState("");
  const [joinAt, setJoinAt] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(formData: FormData) {
    const payload = {
      meetingUrl: String(formData.get("meetingUrl") ?? ""),
      joinAt: String(formData.get("joinAt") ?? "") || undefined,
    };
    startTransition(async () => {
      setMessage(null);
      const response = await fetch("/api/recall/bots", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json()) as { error?: string; meeting?: { id?: string } };
      if (!response.ok) {
        setMessage(body.error ?? "Unable to create Recall bot.");
        return;
      }
      setMeetingUrl("");
      setJoinAt("");
      setMessage(`Created Linus bot for meeting ${body.meeting?.id ?? ""}.`);
    });
  }

  return (
    <form action={submit} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-lg font-semibold">Send Linus to a meeting</h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        This route should be protected by reverse-proxy basic auth on the VPS.
      </p>
      <label className="mt-4 block text-sm font-medium" htmlFor="meetingUrl">
        Meeting URL
      </label>
      <input
        id="meetingUrl"
        name="meetingUrl"
        required
        type="url"
        value={meetingUrl}
        onChange={(event) => setMeetingUrl(event.target.value)}
        className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        placeholder="https://meet.google.com/..."
      />
      <label className="mt-4 block text-sm font-medium" htmlFor="joinAt">
        Join time (optional ISO timestamp)
      </label>
      <input
        id="joinAt"
        name="joinAt"
        value={joinAt}
        onChange={(event) => setJoinAt(event.target.value)}
        className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        placeholder="2026-05-13T15:00:00Z"
      />
      <button
        type="submit"
        disabled={isPending}
        className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-950"
      >
        {isPending ? "Creating..." : "Create bot"}
      </button>
      {message ? <p className="mt-3 text-sm text-zinc-700 dark:text-zinc-300">{message}</p> : null}
    </form>
  );
}
