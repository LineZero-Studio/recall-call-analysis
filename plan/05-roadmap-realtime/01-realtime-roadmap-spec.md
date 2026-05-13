# Story: Realtime Roadmap Spec

## Sequence

Epic 05, Story 01. This is documentation/planning after V1 async flow is stable.

## Objective

Define the future realtime transcription and live speaker-turn extraction implementation path without building it in V1.

## Prerequisites

- V1 async post-meeting flow is implemented or sufficiently specified.

## Scope

- Document Recall `recording_config.realtime_endpoints` requirements.
- Define future realtime webhook route.
- Define `transcript.data` event persistence model.
- Define live speaker-turn extraction timing: per turn or rolling window.
- Define reconciliation with final async transcript.

## Out Of Scope

- Implementing realtime routes.
- Live UI.

## Acceptance Criteria

- Roadmap spec clearly separates realtime from V1.
- Roadmap spec identifies extra costs, complexity, and data retention implications.

## Verification

- Review against Recall realtime transcription docs before implementation.

## Handoff

Next epic: `plan/06-operations-quality/01-tests-and-privacy-review.md`.
