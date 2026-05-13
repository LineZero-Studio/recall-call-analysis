# Story: Analysis Query API

## Sequence

Epic 03, Story 03. Start after extraction outputs are stored.

## Objective

Expose meeting analysis data to the internal UI through protected API routes.

## Prerequisites

- `plan/03-call-analysis/02-post-meeting-extraction.md` complete.

## Scope

- Implement `GET /api/recall/meetings`.
- Implement `GET /api/recall/meetings/[meetingId]`.
- Implement `GET /api/recall/meetings/[meetingId]/analysis`.
- Implement `DELETE /api/recall/meetings/[meetingId]`.
- Apply selected internal access gate.
- Return transcript, speaker-turn, status, and analysis data in UI-friendly shapes.

## Out Of Scope

- UI components.
- Full auth.

## Acceptance Criteria

- Internal API can list meetings and statuses.
- Internal API can fetch meeting detail.
- Internal API can fetch structured analysis and evidence.
- Purge endpoint deletes meeting data according to the selected retention policy.

## Verification

- Run API route tests.
- Run purge behavior tests.

## Handoff

Next epic: `plan/04-internal-ui/01-create-bot-and-meeting-list.md`.
