# Story: Recall Client And Bot Creation

## Sequence

Epic 02, Story 01. Start after storage and job foundation exist.

## Objective

Implement Recall API client support and an internal endpoint/UI path to create a bot named `Linus` for a meeting URL.

## Prerequisites

- `plan/01-recall-foundation/03-storage-and-job-foundation.md` complete.

## Scope

- Implement `lib/recall/client.ts`.
- Implement `lib/recall/retry.ts` for `429`, `503`, and `507`.
- Implement `POST /api/recall/bots`.
- Validate meeting URL and optional join time.
- Create meeting and bot records.
- Use `RECALL_BOT_NAME=Linus`.
- Include configured consent/chat message when supported.

## Out Of Scope

- Webhook handling.
- Transcript processing.
- Full scheduling UI polish.

## Acceptance Criteria

- Internal user can create a Recall bot through the API.
- API uses US West Recall base URL.
- Bot creation is protected by the selected internal access gate.
- Bot and meeting state are persisted.
- Recall retryable statuses are handled.

## Verification

- Run Recall client tests with mocked fetch.
- Manually test against Recall only after env vars and consent message are configured.

## Handoff

Next story: `plan/02-recall-lifecycle/02-webhook-verification-and-event-routing.md`.
