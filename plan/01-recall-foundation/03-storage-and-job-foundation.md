# Story: Storage And Job Foundation

## Sequence

Epic 01, Story 03. Start after config and access gate are complete.

## Objective

Implement Postgres canonical storage, Neo4j graph projection, and the Postgres job table plus worker foundation.

## Prerequisites

- R1 storage stack resolved as self-hosted Postgres plus self-hosted Neo4j.
- R2 graph model resolved as Postgres canonical records plus derived Neo4j projection.
- R3 background job provider resolved as Postgres job table plus worker process.
- `plan/01-recall-foundation/02-config-and-access-gate.md` complete.

## Scope

- Add storage/job dependencies: `pg` and `neo4j-driver`.
- Implement schema/migrations for meetings, bots, webhook events, recordings, transcripts, speakers, speaker turns, extraction runs, analysis entities, evidence spans, and analysis edges if selected.
- Implement `lib/storage/repository.ts`.
- Implement `lib/storage/postgres.ts` and `lib/storage/neo4j.ts`.
- Implement `lib/jobs/enqueue.ts` and `lib/jobs/handlers.ts` foundation.
- Implement Postgres `jobs` table claim/retry behavior.
- Implement initial Neo4j projection/rebuild hooks.
- Add idempotency helpers for duplicate webhook events and duplicate jobs.

## Out Of Scope

- Recall bot creation.
- Transcript processing.
- UI.

## Acceptance Criteria

- Storage can persist and fetch a meeting record.
- Storage can persist a verified webhook event with processing status.
- Postgres job table can enqueue, claim, complete, fail, and retry a test job.
- Neo4j projection can create or merge a test meeting node.
- Schema supports storing full transcript payloads later.

## Verification

- Run storage/job tests.
- Run migration/init command for selected storage stack.
- Run `npm run lint`.

## Handoff

Next epic: `plan/02-recall-lifecycle/01-recall-client-and-bot-creation.md`.
