# Story: Speaker Turn Processing

## Sequence

Epic 03, Story 01. Start after final transcript storage works.

## Objective

Convert final Recall transcripts into normalized speaker turns and evidence spans.

## Prerequisites

- `plan/02-recall-lifecycle/03-async-transcript-workflow.md` complete.

## Scope

- Implement `lib/call-analysis/transcript.ts`.
- Implement `lib/call-analysis/speaker-turns.ts`.
- Normalize speaker/participant data.
- Preserve timestamps and ordinals.
- Store speaker records and speaker turns.
- Create evidence spans from speaker turns.

## Out Of Scope

- LLM extraction.
- Realtime turn ingestion.

## Acceptance Criteria

- Final transcript produces stable speaker-turn records.
- Speaker turns link to meeting and speaker records.
- Evidence spans can reference speaker turns.
- Reprocessing the same transcript is idempotent.

## Verification

- Run transcript fixture tests.
- Run idempotency tests for repeated processing.

## Handoff

Next story: `plan/03-call-analysis/02-post-meeting-extraction.md`.
