import Link from "next/link";
import type { MeetingRow } from "@/lib/storage/types";

export function MeetingList({ meetings }: { meetings: MeetingRow[] }) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-lg font-semibold">Meetings</h2>
      {meetings.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">No Recall meetings stored yet.</p>
      ) : (
        <div className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-800">
          {meetings.map((meeting) => (
            <Link key={meeting.id} href={`/recall/meetings/${meeting.id}`} className="block py-3 hover:opacity-80">
              <div className="font-medium">{meeting.title || meeting.meeting_url}</div>
              <div className="mt-1 text-xs text-zinc-500">
                {meeting.status} · {new Date(meeting.created_at).toLocaleString()}
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
