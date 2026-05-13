# Story: Meeting Analysis Detail UI

## Sequence

Epic 04, Story 02. Start after create-bot and meeting-list UI exist.

## Objective

Display stored transcript, speaker turns, and extracted post-meeting analysis for an internal user.

## Prerequisites

- `plan/04-internal-ui/01-create-bot-and-meeting-list.md` complete.

## Scope

- Implement `app/recall/meetings/[meetingId]/page.tsx`.
- Implement `components/recall/meeting-status.tsx`.
- Implement `components/recall/transcript-viewer.tsx`.
- Implement `components/recall/speaker-turns.tsx`.
- Implement `components/recall/analysis-results.tsx`.
- Render summaries, assumptions, claims, evidence, decisions, tasks, questions, answers, risks, and artifacts.

## Out Of Scope

- Editing analysis outputs.
- Realtime/live UI.

## Acceptance Criteria

- Meeting detail shows lifecycle status.
- Transcript and speaker turns are viewable.
- Extracted analysis is grouped by type.
- Evidence references are visible.
- Empty/failure states are clear.

## Verification

- Run `npm run lint`.
- Run `npm run build`.
- Manually inspect a synthetic or test meeting analysis page.

## Handoff

Next story: `plan/04-internal-ui/03-purge-and-retention-ui.md`.
