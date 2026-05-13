# Story: Tests And Privacy Review

## Sequence

Epic 06, Story 01. Run before using real meeting data broadly.

## Objective

Add verification coverage and review the Linode VPS Recall service for internal-data safety.

## Prerequisites

- Core V1 implementation is complete enough to run.

## Scope

- Test Recall config validation.
- Test Recall retry behavior.
- Test Recall webhook verification.
- Test event routing and idempotency.
- Test transcript-to-speaker-turn normalization.
- Test extraction output validation.
- Test internal access gate.
- Test purge behavior.
- Review logs for raw transcript/speaker-turn leakage.

## Out Of Scope

- Full production security audit.
- Multi-tenant auth tests.

## Acceptance Criteria

- `npm run test` passes.
- `npm run lint` passes.
- `npm run build` passes.
- Tests use synthetic fixtures only.
- Raw meeting content is not logged by default.
- Internal access gate is active before real meeting data is used.

## Verification

- Run final verification commands.
- Inspect VPS env/config, reverse proxy rules, firewall, and process supervision before live Recall test.

## Handoff

Next story: `plan/06-operations-quality/02-docs-and-deployment.md`.
