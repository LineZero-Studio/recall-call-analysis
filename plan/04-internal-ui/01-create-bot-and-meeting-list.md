# Story: Create Bot And Meeting List UI

## Sequence

Epic 04, Story 01. Start after protected analysis query APIs exist.

## Objective

Build the first internal Recall UI for creating bots and viewing meeting processing status.

## Prerequisites

- `plan/03-call-analysis/03-analysis-query-api.md` complete.

## Scope

- Implement `app/recall/page.tsx`.
- Implement `components/recall/recall-shell.tsx`.
- Implement `components/recall/create-bot-form.tsx`.
- Implement `components/recall/meeting-list.tsx`.
- Show bot/recording/transcript/extraction status.
- Apply selected internal access protection.

## Out Of Scope

- Detailed transcript viewer.
- Analysis detail UI.

## Acceptance Criteria

- Internal user can submit a meeting URL to create `Linus` bot.
- UI shows current meetings and processing status.
- UI clearly indicates internal/dev status and configured Recall region.

## Verification

- Run `npm run lint`.
- Run `npm run build`.
- Manually test protected UI route.

## Handoff

Next story: `plan/04-internal-ui/02-meeting-analysis-detail.md`.
