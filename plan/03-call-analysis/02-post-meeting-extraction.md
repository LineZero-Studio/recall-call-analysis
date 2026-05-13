# Story: Post-Meeting Extraction

## Sequence

Epic 03, Story 02. Start after speaker turns and evidence spans exist.

## Objective

Extract structured post-meeting call analysis from the final transcript and speaker turns.

## Prerequisites

- `plan/03-call-analysis/01-speaker-turn-processing.md` complete.

## Scope

- Implement `lib/call-analysis/extraction.ts`.
- Implement `lib/call-analysis/prompts.ts`.
- Implement `lib/call-analysis/validate.ts`.
- Extract speaker-turn summaries, meeting summary, assumptions, claims, evidence, decisions, tasks, questions, answers, risks, and artifacts.
- Store extraction runs and analysis entities.
- Link analysis entities to evidence spans.

## Out Of Scope

- Live extraction.
- Realtime transcript events.
- Graph visualization.

## Acceptance Criteria

- Extraction outputs are structured and validated.
- Every claim-like output links to evidence.
- Assumptions are distinguishable from claims/facts.
- Decisions include status/confidence when inferred.
- Extraction can be rerun without corrupting transcript storage.

## Verification

- Run extraction validation tests.
- Run snapshot tests against synthetic transcript fixtures.

## Handoff

Next story: `plan/03-call-analysis/03-analysis-query-api.md`.
