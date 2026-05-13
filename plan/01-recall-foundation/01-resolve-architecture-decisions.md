# Story: Resolve Architecture Decisions

## Sequence

Epic 01, Story 01. This is the first task after the Recall/Linode VPS pivot.

## Objective

Record the resolved decisions required before implementing durable Recall call analysis on a Linode VPS with runtime services constrained to the VPS itself.

## Status

Completed by user decision: self-hosted Postgres plus self-hosted Neo4j, Postgres job table plus worker, reverse-proxy basic auth, privacy-forward consent message, and keep-until-manual-deletion with purge by meeting/recording.

## Prerequisites

- Revised `features/graph-database.md`, `architecture.md`, and `implementation.md` exist.

## Scope

- Choose V1 storage stack.
- Choose V1 graph model.
- Choose background job provider.
- Choose internal access protection mechanism.
- Finalize bot consent/chat message.
- Finalize retention/deletion default.

## Out Of Scope

- Writing product code.
- Adding dependencies before decisions are made.

## Acceptance Criteria

- `architecture.md` has R1-R6 marked resolved.
- `implementation.md` has concrete package, schema, and job-provider decisions.
- Task sequencing files are updated if decisions change implementation order.

## Verification

- Review specs for contradictions with the Recall/Linode VPS pivot.

## Handoff

Next story: `plan/01-recall-foundation/02-config-and-access-gate.md`.
