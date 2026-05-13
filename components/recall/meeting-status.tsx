import type { MeetingDetail } from "@/lib/storage/types";

export function MeetingStatus({ detail }: { detail: MeetingDetail }) {
  const rows = [
    ["Meeting", detail.meeting.status],
    ["Bot", detail.bot?.status ?? "not created"],
    ["Recording", detail.recording?.status ?? "not available"],
    ["Transcript", detail.transcript?.status ?? "not available"],
  ];

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-lg font-semibold">Status</h2>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-900">
            <dt className="text-xs uppercase tracking-wide text-zinc-500">{label}</dt>
            <dd className="mt-1 text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
