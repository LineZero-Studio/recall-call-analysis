import type { SpeakerRow, SpeakerTurnRow } from "@/lib/storage/types";

export function SpeakerTurns({
  speakers,
  turns,
}: {
  speakers: SpeakerRow[];
  turns: SpeakerTurnRow[];
}) {
  const speakerById = new Map(speakers.map((speaker) => [speaker.id, speaker]));
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-lg font-semibold">Speaker turns</h2>
      <div className="mt-4 max-h-[32rem] space-y-3 overflow-auto pr-2">
        {turns.length === 0 ? <p className="text-sm text-zinc-600 dark:text-zinc-400">No speaker turns yet.</p> : null}
        {turns.map((turn) => (
          <article key={turn.id} className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-900">
            <div className="text-xs font-medium text-zinc-500">
              {speakerById.get(turn.speaker_id ?? "")?.name ?? "Unknown speaker"} · turn {turn.ordinal + 1}
            </div>
            <p className="mt-2 text-sm leading-6">{turn.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
