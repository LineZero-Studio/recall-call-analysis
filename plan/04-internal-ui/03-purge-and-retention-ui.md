# Story: Purge And Retention UI

## Sequence

Epic 04, Story 03. Start after meeting analysis detail UI exists.

## Objective

Add internal controls for deleting stored meeting data according to the selected retention/deletion policy.

## Prerequisites

- `plan/04-internal-ui/02-meeting-analysis-detail.md` complete.

## Scope

- Implement `components/recall/purge-meeting-control.tsx`.
- Add explicit confirmation for purge.
- Surface deletion success/failure.
- Document what gets deleted.

## Out Of Scope

- Automated retention jobs unless selected in R6.
- User-level authorization controls beyond V1 internal gate.

## Acceptance Criteria

- Internal user can purge one meeting/recording.
- UI explains deletion consequences.
- Purge does not affect unrelated meetings.

## Verification

- Run purge UI smoke test against test data.
- Run `npm run lint` and `npm run build`.

## Handoff

Next epic: `plan/05-roadmap-realtime/01-realtime-roadmap-spec.md`.
