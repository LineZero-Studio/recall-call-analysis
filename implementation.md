# Implementation Spec: Recall Call Analysis Service

## Status

Revised Step 3 implementation spec after the Recall/Linode VPS pivot. This supersedes the earlier local Kuzu and Vercel implementation specs.

Implementation decisions R1-R6 are resolved: self-hosted Postgres plus self-hosted Neo4j, Postgres job table plus worker, reverse-proxy basic auth, privacy-forward consent, and manual purge retention.

## Implementation Principles

- Preserve the separate Fathom-to-Notion integration unless explicitly changed later.
- Use Recall.ai in `us-west-2` only.
- Use a Linode VPS as the deployed backend.
- Keep runtime infrastructure on the VPS itself, except for Recall.ai as the external meeting provider.
- Treat V1 as internal-only.
- Verify every Recall webhook before accepting or processing it.
- Store everything at first, but avoid raw transcript/speaker-turn logs.
- Use Postgres as canonical source of truth.
- Use Neo4j as a rebuildable derived semantic graph projection.
- Run V1 extraction after the final async transcript is available.
- Keep realtime transcription and live speaker-turn extraction as roadmap work.

## Package Decisions

Add these runtime dependencies:

| Package | Purpose |
| --- | --- |
| `pg` | Postgres client for canonical storage and job table access. |
| `neo4j-driver` | Neo4j client for graph projection writes and graph reads. |
| `zod` | Runtime validation for Recall payloads, API inputs, extraction outputs, and config. |

Add these development dependencies:

| Package | Purpose |
| --- | --- |
| `vitest` | Unit tests for verification, parsing, state transitions, graph projection, and extraction validation. |

Use SQL migration files or a small migration runner for Postgres schema setup. Do not add Redis/BullMQ for V1.

## Environment Variables

Keep Recall service variables in this repo and leave Fathom/Notion variables in the separate integration repo.

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `RECALL_REGION` | Yes | `us-west-2` | Recall region. Must remain US West. |
| `RECALL_API_KEY` | Yes | empty | Region-matched Recall API key. |
| `RECALL_WORKSPACE_VERIFICATION_SECRET` | Yes | empty | Secret for verifying Recall requests. |
| `PUBLIC_API_BASE_URL` | Yes | empty | Public VPS HTTPS base URL used in Recall config/callbacks. |
| `RECALL_BOT_NAME` | Yes | `Linus` | Visible bot name. |
| `RECALL_CONSENT_MESSAGE` | Yes | privacy-forward default | Chat/consent message sent when supported. |
| `RECALL_SERVICE_ENABLED` | Yes | `false` | Enables Recall service routes. |
| `RECALL_INTERNAL_MODE` | Yes | `true` | Marks service as internal V1. |
| `RECALL_LOG_RAW_PAYLOADS` | No | `false` | Must remain false for normal use. |
| `ANALYSIS_GENERATION_ENABLED` | No | `true` | Enables post-transcript extraction. |
| `POSTGRES_URL` | Yes | empty | Connection string for self-hosted VPS Postgres. |
| `NEO4J_URI` | Yes | `bolt://localhost:7687` | Connection URI for self-hosted VPS Neo4j. |
| `NEO4J_USER` | Yes | `neo4j` | Neo4j username. |
| `NEO4J_PASSWORD` | Yes | empty | Neo4j password. |
| `WORKER_ENABLED` | Yes | `false` | Enables background worker process. |
| `JOB_POLL_INTERVAL_MS` | No | `1000` | Worker polling interval for Postgres job table. |

Default consent message:

```text
Linus is recording and transcribing this meeting for internal use. The transcript and analysis may include speaker turns, decisions, tasks, assumptions, claims, and supporting evidence.
```

## File Layout

Use this structure once implementation begins:

```text
app/
  recall/
    page.tsx
    meetings/
      page.tsx
      [meetingId]/page.tsx
  api/
    recall/
      bots/route.ts
      webhooks/route.ts
      meetings/route.ts
      meetings/[meetingId]/route.ts
      meetings/[meetingId]/analysis/route.ts

components/
  recall/
    recall-shell.tsx
    create-bot-form.tsx
    meeting-list.tsx
    meeting-status.tsx
    transcript-viewer.tsx
    speaker-turns.tsx
    analysis-results.tsx
    purge-meeting-control.tsx

lib/
  recall/
    config.ts
    client.ts
    retry.ts
    verify.ts
    types.ts
    webhook-events.ts
    state-machine.ts
  call-analysis/
    types.ts
    transcript.ts
    speaker-turns.ts
    extraction.ts
    prompts.ts
    validate.ts
  storage/
    types.ts
    postgres.ts
    neo4j.ts
    repository.ts
    migrations.ts
  jobs/
    types.ts
    enqueue.ts
    handlers.ts
    worker.ts
  internal-access/
    guard.ts
```

`storage/postgres.ts` is canonical. `storage/neo4j.ts` writes derived graph projections and must be rebuildable from Postgres records.

## Recall Client

File: `lib/recall/client.ts`

Responsibilities:

- Use `https://us-west-2.recall.ai/api/v1`.
- Create Recall bots.
- Create async transcript jobs after `recording.done`.
- Fetch final transcript after `transcript.done`.
- Fetch recording/bot metadata as needed.
- Use retry behavior for Recall responses `429`, `503`, and `507`.

Bot creation payload should include:

- `meeting_url`.
- `join_at` when provided, or immediate join behavior if supported and intentionally used.
- `bot_name: "Linus"` by default.
- Consent/chat message when configured and supported.

## Recall Request Verification

File: `lib/recall/verify.ts`

Responsibilities:

- Verify dashboard webhook requests from Recall before processing.
- Use raw request body exactly as received.
- Use `RECALL_WORKSPACE_VERIFICATION_SECRET` for the new account unless Recall dashboard setup proves a separate endpoint secret is required.
- Reject unverified requests before persistence, enqueueing, or processing.

The implementation must follow current Recall verification docs during coding. Do not copy Fathom verification logic blindly.

## API Routes

### `POST /api/recall/bots`

Purpose: create a Recall bot for a meeting URL.

Required behavior:

- Check `RECALL_SERVICE_ENABLED`.
- Assume reverse-proxy basic auth protects this route in deployed VPS environments.
- Validate meeting URL and optional join time.
- Create Postgres meeting record.
- Call Recall create bot.
- Persist Recall bot ID/status in Postgres.
- Return meeting/bot state.

### `POST /api/recall/webhooks`

Purpose: receive Recall dashboard webhooks.

Required behavior:

- Remain publicly reachable for Recall.
- Read raw body.
- Verify Recall signature.
- Reject invalid requests.
- Persist verified event metadata and payload in Postgres.
- Enqueue job by inserting into Postgres `jobs`.
- Return 2xx quickly.

### `GET /api/recall/meetings`

Purpose: list internal meetings and processing status.

### `GET /api/recall/meetings/[meetingId]`

Purpose: fetch meeting detail, bot/recording/transcript status, speaker turns, and analysis summary.

### `DELETE /api/recall/meetings/[meetingId]`

Purpose: enqueue or run purge for stored meeting data.

### `GET /api/recall/meetings/[meetingId]/analysis`

Purpose: fetch structured analysis entities and evidence.

## Job Implementation

V1 uses a Postgres `jobs` table plus separate worker process. The app enqueues jobs by inserting rows. The worker claims pending jobs with row locking, executes handlers, and records retry/failure state.

Required jobs:

| Job | Trigger | Work |
| --- | --- | --- |
| `handle-bot-event` | `bot.*` webhook | Update bot lifecycle state. |
| `handle-recording-done` | `recording.done` webhook | Store recording metadata and enqueue transcript creation. |
| `create-async-transcript` | Recording completion | Call Recall create async transcript endpoint. |
| `handle-recording-failed` | `recording.failed` webhook | Mark failure and surface status. |
| `handle-transcript-done` | `transcript.done` webhook | Fetch transcript and enqueue processing. |
| `handle-transcript-failed` | `transcript.failed` webhook | Mark failure and surface status. |
| `process-transcript` | Final transcript fetched | Store transcript and speaker turns. |
| `extract-analysis` | Transcript processed | Produce and store structured call analysis. |
| `sync-neo4j-meeting` | Analysis stored or graph retry | Project meeting analysis into Neo4j. |
| `purge-meeting` | Manual purge request | Delete Postgres records and Neo4j projection data for a meeting/recording. |

Jobs must be idempotent. Duplicate Recall webhooks must not duplicate transcript, turns, analysis entities, or Neo4j graph nodes.

## Storage Contract

`lib/storage/repository.ts` should expose an app-level repository backed by Postgres for canonical data and Neo4j for graph projection.

Required operations:

- Create/update meeting.
- Create/update Recall bot.
- Persist verified webhook event.
- Mark webhook processing state.
- Enqueue and claim jobs.
- Create/update recording.
- Create/update transcript.
- Upsert speakers.
- Upsert speaker turns.
- Create extraction run.
- Upsert analysis entities.
- Upsert evidence spans.
- Upsert analysis edges.
- Project analysis data to Neo4j.
- Rebuild Neo4j projection from Postgres for a meeting.
- Fetch meeting list/detail.
- Fetch analysis for a meeting.
- Purge meeting by ID.

## Postgres Logical Schema

Postgres is the canonical store and requires these logical tables.

| Object | Key Fields |
| --- | --- |
| `meetings` | id, meeting_url, title, status, created_at, updated_at, purged_at. |
| `recall_bots` | id, meeting_id, recall_bot_id, status, join_at, metadata, timestamps. |
| `webhook_events` | id, recall_event_type, recall_event_id/source hash, verified_at, processing_status, payload, timestamps. |
| `recordings` | id, meeting_id, recall_recording_id, status, metadata, timestamps. |
| `transcripts` | id, meeting_id, recall_transcript_id, status, text/payload, language, timestamps. |
| `speakers` | id, meeting_id, recall_participant_id, name, email, metadata. |
| `speaker_turns` | id, meeting_id, speaker_id, start_time, end_time, text, ordinal, source_payload. |
| `extraction_runs` | id, meeting_id, status, model/provider, prompt_version, input_hash, error, timestamps. |
| `analysis_entities` | id, meeting_id, type, title, summary, status, confidence, payload, timestamps. |
| `evidence_spans` | id, meeting_id, speaker_turn_id, start_time, end_time, quote/text, text_hash. |
| `analysis_edges` | id, meeting_id, from_id, to_id, type, confidence, payload. |
| `graph_sync_state` | id, meeting_id, source_table, source_id, neo4j_id, status, error, timestamps. |
| `jobs` | id, type, status, payload, attempts, max_attempts, run_at, locked_at, locked_by, error, timestamps. |

## Neo4j Projection Schema

Neo4j stores a rebuildable semantic graph derived from Postgres.

Initial labels:

- `Meeting`
- `Bot`
- `Recording`
- `Transcript`
- `Speaker`
- `SpeakerTurn`
- `Evidence`
- `Summary`
- `Assumption`
- `Claim`
- `Decision`
- `Task`
- `Question`
- `Answer`
- `Risk`
- `Artifact`

Initial relationships:

- `RECORDED_BY`
- `HAS_RECORDING`
- `HAS_TRANSCRIPT`
- `HAS_SPEAKER`
- `HAS_TURN`
- `SPOKE`
- `SUMMARIZES`
- `SUPPORTED_BY`
- `MENTIONED_IN`
- `DECIDES`
- `CREATES_TASK`
- `ASKS`
- `ANSWERS`
- `RAISES_RISK`
- `REFERENCES`
- `RELATED_TO`

Neo4j nodes should use stable IDs derived from Postgres IDs. Neo4j write operations must be idempotent via `MERGE`.

## Transcript And Speaker-Turn Processing

File: `lib/call-analysis/speaker-turns.ts`

Responsibilities:

- Convert final Recall transcript payload into normalized speaker turns.
- Preserve speaker identity data when available.
- Preserve timestamps/ordinals.
- Hash turn text for idempotent storage.
- Avoid logging turn text by default.

## Post-Meeting Extraction

Files:

- `lib/call-analysis/extraction.ts`
- `lib/call-analysis/prompts.ts`
- `lib/call-analysis/validate.ts`

V1 extraction outputs:

- Speaker-turn summaries.
- Meeting summary.
- Assumptions.
- Claims.
- Evidence spans.
- Decisions.
- Tasks/action items.
- Questions.
- Answers.
- Risks/open issues.
- Artifacts.

Extraction requirements:

- Outputs must reference speaker turns or evidence spans.
- Assumptions must be distinguishable from claims/facts.
- Decisions may be inferred but must carry evidence and confidence/status metadata.
- Extraction must be safe to rerun.
- Extraction errors must not corrupt stored transcript data.

LLM provider choice is not finalized in this spec. If no provider is configured, extraction can remain pending while transcript/speaker turns are stored.

## Internal Access

V1 uses reverse-proxy basic auth for internal UI and bot-creation routes.

Expected reverse proxy behavior:

- Protect `/recall` and `/api/recall/bots`.
- Protect meeting list/detail/analysis API routes.
- Leave `/api/recall/webhooks` publicly reachable.
- Rely on Recall signature verification for `/api/recall/webhooks`.

Application code should still validate `RECALL_SERVICE_ENABLED` and avoid exposing raw data through unguarded routes.

## Internal UI

Route: `/recall`

Initial screens/components:

- Create bot form.
- Meeting list.
- Meeting status detail.
- Bot/recording/transcript lifecycle status.
- Transcript viewer.
- Speaker-turn viewer.
- Analysis sections for summaries, assumptions, claims, evidence, decisions, tasks, questions, answers, risks, artifacts.
- Delete/purge meeting control.

The UI must be behind reverse-proxy basic auth before real data is used.

## Retention And Purge

V1 keeps meeting data until manual deletion. Purge by meeting/recording must:

- Remove or tombstone Postgres meeting data and child records.
- Remove Neo4j graph projection for the meeting.
- Preserve enough audit/status metadata to know a purge occurred, unless a full hard delete is explicitly chosen later.
- Avoid deleting unrelated meetings or shared speaker records unless scoped to the meeting.

## Roadmap: Realtime Transcription

Do not implement in V1. Keep the design compatible with later:

- `recording_config.realtime_endpoints` in Recall bot creation.
- Realtime webhook route for `transcript.data`.
- Incremental speaker-turn storage.
- Live speaker-turn summaries.
- Reconciliation against final async transcript.

## Testing Plan

Core test areas:

- Recall config validation.
- Recall retry behavior for `429`, `503`, `507`.
- Recall webhook verification fixtures.
- Bot creation request validation.
- Webhook event routing to job types.
- Postgres job claiming/idempotency.
- Neo4j projection idempotency.
- Transcript-to-speaker-turn normalization.
- Extraction output validation.
- Purge behavior across Postgres and Neo4j.

## Implementation Risks

| Risk | Mitigation |
| --- | --- |
| VPS app process can crash or restart during long work. | Use durable Postgres job state and a supervised worker process. |
| VPS disk/backups become operationally important. | Define backup and restore steps for Postgres and Neo4j before broad internal use. |
| Internal-only app is accidentally public. | Protect UI/API with reverse-proxy basic auth and leave only verified webhook route public. |
| Recall webhook verification differs from Fathom. | Implement Recall-specific verification from docs. |
| Duplicate webhooks create duplicate data. | Store webhook IDs/hashes and make jobs idempotent. |
| Transcript payloads are large. | Store transcript text/payload in Postgres `text`/`jsonb` fields and avoid raw logs. |
| Neo4j projection can drift from Postgres. | Treat Postgres as canonical and provide graph rebuild jobs. |
| LLM extraction hallucinates. | Require evidence references and validation. |
| Logs leak transcript text. | Redact by default and keep raw payload logging disabled. |

## Done Criteria For Revised V1

- VPS deployment can create a Recall bot named `Linus` in `us-west-2`.
- Recall webhooks are verified.
- Bot/recording/transcript lifecycle is tracked in Postgres.
- Async transcript creation starts after `recording.done`.
- Final transcript is fetched and stored in Postgres.
- Speaker turns are derived and stored in Postgres.
- Post-meeting analysis is extracted and stored in Postgres.
- Analysis graph is projected into Neo4j.
- Internal UI displays meeting analysis behind reverse-proxy basic auth.
- Meeting data can be purged from Postgres and Neo4j.
- Separate Fathom-to-Notion integration still works independently.

## Next Action

Proceed through task sequencing starting at `plan/01-recall-foundation/02-config-and-access-gate.md`.
