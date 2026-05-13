import Link from "next/link";
import { AnalysisResults } from "@/components/recall/analysis-results";
import { MeetingStatus } from "@/components/recall/meeting-status";
import { PurgeMeetingControl } from "@/components/recall/purge-meeting-control";
import { SpeakerTurns } from "@/components/recall/speaker-turns";
import { getMeetingDetail } from "@/lib/storage/repository";

export const dynamic = "force-dynamic";

export default async function RecallMeetingPage({
  params,
}: {
  params: Promise<{ meetingId: string }>;
}) {
  const { meetingId } = await params;
  const detail = await getMeetingDetail(meetingId).catch(() => null);

  if (!detail) {
    return (
      <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950 dark:bg-black dark:text-zinc-50">
        <div className="mx-auto max-w-3xl">
          <Link href="/recall" className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
            Back to Recall
          </Link>
          <h1 className="mt-4 text-2xl font-semibold">Meeting not found</h1>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950 dark:bg-black dark:text-zinc-50">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link href="/recall" className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
          Back to Recall
        </Link>
        <header>
          <h1 className="text-3xl font-semibold tracking-tight">{detail.meeting.title || detail.meeting.meeting_url}</h1>
          <p className="mt-2 text-sm text-zinc-500">{detail.meeting.id}</p>
        </header>
        <MeetingStatus detail={detail} />
        <div className="grid gap-6 lg:grid-cols-2">
          <SpeakerTurns speakers={detail.speakers} turns={detail.speakerTurns} />
          <AnalysisResults entities={detail.analysisEntities} evidence={detail.evidenceSpans} />
        </div>
        <PurgeMeetingControl meetingId={detail.meeting.id} />
      </div>
    </main>
  );
}
