# Story: Webhook Verification And Event Routing

## Sequence

Epic 02, Story 02. Start after Recall client and bot creation exist.

## Objective

Receive, verify, persist, and route Recall dashboard webhooks without doing long-running work in the webhook response.

## Prerequisites

- `plan/02-recall-lifecycle/01-recall-client-and-bot-creation.md` complete.

## Scope

- Implement `lib/recall/verify.ts` using current Recall docs.
- Implement `lib/recall/webhook-events.ts`.
- Implement `lib/recall/state-machine.ts` for lifecycle state updates.
- Implement `POST /api/recall/webhooks`.
- Persist verified webhook events.
- Reject unverified webhooks.
- Route events to job types.

## Out Of Scope

- Realtime transcript endpoint.
- Transcript extraction logic.

## Acceptance Criteria

- Webhook verification uses raw request body.
- Invalid webhooks are rejected before persistence or enqueueing.
- Valid webhooks return 2xx quickly.
- Duplicate webhook events do not duplicate processing.
- Bot, recording, and transcript event types are recognized.

## Verification

- Run verification tests with fixtures/mocks.
- Run webhook route tests.
- Confirm raw transcript text is not logged.

## Handoff

Next story: `plan/02-recall-lifecycle/03-async-transcript-workflow.md`.
