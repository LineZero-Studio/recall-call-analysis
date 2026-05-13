# Story: Async Transcript Workflow

## Sequence

Epic 02, Story 03. Start after webhook verification and event routing are complete.

## Objective

Implement the V1 post-meeting transcript workflow from `recording.done` to final transcript storage.

## Prerequisites

- `plan/02-recall-lifecycle/02-webhook-verification-and-event-routing.md` complete.

## Scope

- Implement `handle-recording-done` job.
- Implement `create-async-transcript` job.
- Implement `handle-transcript-done` job.
- Implement `handle-recording-failed` and `handle-transcript-failed` status handling.
- Fetch final transcript after `transcript.done`.
- Store full transcript payload/text.

## Out Of Scope

- Realtime transcription.
- Speaker-turn analysis.
- UI rendering.

## Acceptance Criteria

- `recording.done` leads to async transcript creation.
- `transcript.done` leads to transcript retrieval and storage.
- Failure webhooks update meeting status.
- Transcript jobs are idempotent.
- Large transcript payloads are handled by the selected storage stack.

## Verification

- Run mocked job tests.
- Run an end-to-end Recall sandbox/manual test if credentials and meeting URL are available.

## Handoff

Next epic: `plan/03-call-analysis/01-speaker-turn-processing.md`.
