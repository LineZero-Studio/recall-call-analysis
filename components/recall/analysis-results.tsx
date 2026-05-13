import type { AnalysisEntityRow, EvidenceSpanRow } from "@/lib/storage/types";

const ORDER = [
  "meeting_summary",
  "turn_summary",
  "decision",
  "task",
  "assumption",
  "claim",
  "question",
  "answer",
  "risk",
  "artifact",
];

export function AnalysisResults({
  entities,
  evidence,
}: {
  entities: AnalysisEntityRow[];
  evidence: EvidenceSpanRow[];
}) {
  const evidenceById = new Map(evidence.map((span) => [span.id, span]));
  const grouped = ORDER.map((type) => [type, entities.filter((entity) => entity.type === type)] as const).filter(
    ([, rows]) => rows.length > 0,
  );

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-lg font-semibold">Analysis</h2>
      {grouped.length === 0 ? <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">No analysis yet.</p> : null}
      <div className="mt-4 space-y-5">
        {grouped.map(([type, rows]) => (
          <div key={type}>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">{type.replace(/_/g, " ")}</h3>
            <div className="mt-2 space-y-2">
              {rows.map((entity) => (
                <article key={entity.id} className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-900">
                  <div className="font-medium">{entity.title}</div>
                  <p className="mt-1 text-sm leading-6 text-zinc-700 dark:text-zinc-300">{entity.summary}</p>
                  {entity.confidence !== null ? (
                    <div className="mt-2 text-xs text-zinc-500">confidence {entity.confidence}</div>
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>
      {evidenceById.size > 0 ? (
        <p className="mt-4 text-xs text-zinc-500">{evidenceById.size} evidence spans stored for this meeting.</p>
      ) : null}
    </section>
  );
}
