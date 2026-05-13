# Story: Config And Access Gate

## Sequence

Epic 01, Story 02. Start after R1-R6 are resolved.

## Objective

Add Recall service configuration and reverse-proxy basic auth assumptions for V1 internal access protection.

## Prerequisites

- `plan/01-recall-foundation/01-resolve-architecture-decisions.md` complete.

## Scope

- Add Recall service env vars.
- Implement `lib/recall/config.ts`.
- Implement app-level safety checks in `lib/internal-access/*` where useful, while documenting that deployed V1 access is enforced by the reverse proxy.
- Keep Recall env vars independent from the separate Fathom-to-Notion repo.
- Add safe config validation and startup/status behavior.

## Out Of Scope

- Recall API client.
- Webhook processing.
- Storage schema.

## Acceptance Criteria

- `RECALL_REGION` defaults to or validates as `us-west-2`.
- `RECALL_BOT_NAME` defaults to `Linus`.
- Missing Recall secrets produce clear disabled/setup states.
- Internal UI/API routes are designed to sit behind reverse-proxy basic auth.
- `/api/recall/webhooks` remains public and protected by Recall signature verification instead of basic auth.
- The separate Fathom-to-Notion route is not affected.

## Verification

- Run config/access tests.
- Run `npm run lint`.

## Handoff

Next story: `plan/01-recall-foundation/03-storage-and-job-foundation.md`.
