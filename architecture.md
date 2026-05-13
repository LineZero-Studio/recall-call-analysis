# Architecture Spec: Recall Call Analysis Service

## Status

Revised Step 2 architecture draft after the Recall/Linode VPS pivot. This supersedes the earlier local-first Kuzu and Vercel architectures.

Architecture decisions R1-R6 are resolved and constrained to services running on the VPS itself.

## Settled Architecture Decisions

| Area | Decision |
| --- | --- |
| Meeting data provider | Recall.ai |
| Recall region | `us-west-2` |
| Bot name | `Linus` |
| Deployment target | Linode VPS |
| Infrastructure constraint | Runtime infrastructure must run on the VPS itself, except for Recall.ai as the external meeting provider. |
| V1 audience | Internal only |
| Full auth | Roadmap item |
| V1 transcription mode | Recall async/post-meeting transcription |
| V1 extraction timing | After final transcript |
| Roadmap transcription | Realtime transcription |
| Roadmap extraction | Live per-speaker-turn or rolling-window extraction |
| Storage behavior | Store everything at first |
| Storage stack | Self-hosted Postgres as source of truth plus self-hosted Neo4j as a derived semantic graph. |
| Graph model | Hybrid: Postgres stores canonical records and analysis outputs; Neo4j stores graph projection for traversal/semantic recall. |
| Background jobs | Postgres job table plus separate worker process. |
| Internal access protection | Reverse-proxy basic auth for internal UI and bot-creation routes; Recall webhook route remains public and signature-verified. |
| Consent message | Privacy-forward default message. |
| Retention/deletion | Keep until manual deletion plus purge by meeting/recording. |
| Separate Fathom/Notion path | Remains independently operable |

## Superseded Architecture

The previous architecture selected Kuzu, local-only APIs, local embeddings, and a one-command local setup. That architecture is superseded for this Recall service pivot because the system now intentionally uses a deployed VPS backend to receive Recall webhooks and store meeting data.

The Vercel architecture is also superseded. Serverless constraints and managed platform services are no longer part of the decision space. Kuzu, Neo4j, Postgres, Redis, workers, reverse proxies, and VPN-style gates are only considered when they run on the VPS itself.

## System Shape

```text
Internal UI
-> VPS API creates Recall bot named Linus
-> Recall bot joins meeting and records
-> Recall dashboard webhooks hit the VPS public HTTPS endpoint
-> VPS app verifies webhook signatures
-> webhook handler records event and schedules background work
-> recording.done job creates async transcript
-> transcript.done job fetches transcript
-> transcript processor stores transcript and speaker turns
-> extraction job stores summaries, assumptions, claims, evidence, decisions, tasks, questions, answers, risks, artifacts
-> internal UI displays post-meeting analysis
```

## Linode VPS Constraints

| Constraint | Architecture Implication |
| --- | --- |
| Public internet endpoint | Recall webhooks need a public HTTPS route, while internal UI/bot creation need a gate. |
| Always-on runtime | Long-running app and worker processes can run on the VPS. |
| VPS-owned persistence | Databases, queues, graph stores, and local volumes can run on the VPS, but backups become our responsibility. |
| Process supervision | App, worker, database, queue, reverse proxy, and graph services need process/container management. |
| Runtime logs | Raw transcript and speaker-turn content must not be logged by default. |
| Secrets | Recall secrets and storage credentials should live in VPS env files or process manager secrets, not source control. |
| Server hardening | Firewall, TLS, OS updates, SSH access, and backups are operational requirements. |

## Trust Boundaries

| Boundary | Rule |
| --- | --- |
| Recall.ai | Source of bot, recording, transcript, and webhook events. |
| VPS backend | Trusted internal service boundary for V1; receives and stores meeting data. |
| Postgres | Source of truth for meetings, bots, webhooks, recordings, transcripts, speakers, turns, jobs, extraction runs, analysis records, evidence, and purge state. |
| Neo4j | Derived semantic graph projection from Postgres analysis records and evidence links. |
| Internal UI | Internal-only access protected by reverse-proxy basic auth. |
| Separate Fathom/Notion route | Separate path, not governed by Recall service lifecycle. |
| Roadmap realtime endpoints | Disabled until explicitly implemented. |

## V1 Runtime Components

| Component | Responsibility |
| --- | --- |
| Recall client | Creates bots, starts async transcript jobs, fetches recordings/transcripts, handles retryable Recall statuses. |
| Recall verifier | Verifies Recall webhook/callback signatures using region-matched secrets. |
| Webhook handler | Receives dashboard webhooks, verifies them, persists event metadata, schedules background work, and returns quickly. |
| Job runner | Processes recording/transcript/extraction jobs outside the immediate webhook response using a Postgres job table plus worker process. |
| Postgres repository | Stores canonical meetings, bots, recordings, transcripts, speaker turns, extraction runs, analysis entities, evidence, graph edges, webhook events, and jobs. |
| Neo4j graph repository | Projects analysis entities, evidence spans, speakers, meetings, and relationships into Neo4j for traversal and semantic recall. |
| Transcript processor | Converts final transcript payloads into speaker turns and evidence spans. |
| Extraction engine | Extracts summaries, assumptions, claims, evidence, decisions, tasks, questions, answers, risks, and artifacts. |
| Internal UI | Creates bots and displays meeting analysis. |
| Deletion service | Deletes or purges data for a meeting/recording. |

## Recall Integration Flow

### Bot Creation

```text
POST /api/recall/bots
-> validate internal access
-> validate meeting URL and optional join time
-> create Recall bot in us-west-2
-> bot_name = Linus
-> include consent/chat message when configured
-> store bot + meeting record
```

### Dashboard Webhooks

```text
POST /api/recall/webhooks
-> read raw body
-> verify Recall signature
-> reject unverified requests
-> persist webhook event metadata/payload
-> enqueue relevant job
-> return 2xx quickly
```

V1 webhook event interests:

- `bot.*`
- `recording.done`
- `recording.failed`
- `transcript.done`
- `transcript.failed`

### Async Transcript Flow

```text
recording.done webhook
-> enqueue create-transcript job
-> call Recall create async transcript endpoint
-> wait for transcript.done webhook
-> enqueue transcript-processing job
-> fetch/store final transcript
-> derive speaker turns
-> run post-meeting extraction
```

## Roadmap Realtime Flow

Realtime is not V1. When implemented later:

```text
create bot with recording_config.realtime_endpoints
-> Recall sends transcript.data events during call
-> verify realtime webhook requests
-> store finalized speaker turns incrementally
-> run live extraction per turn or rolling window
-> reconcile live output with final transcript after call
```

## Logical Data Model

Postgres is the canonical physical store. Neo4j is a derived graph projection and can be rebuilt from Postgres.

| Record | Purpose |
| --- | --- |
| `meeting` | Internal meeting/call record created from a meeting URL or Recall bot. |
| `recall_bot` | Recall bot ID, status, meeting URL, join time, metadata, lifecycle status. |
| `recall_webhook_event` | Verified webhook event log with processing status. |
| `recording` | Recall recording ID, status, media metadata, timestamps. |
| `transcript` | Final transcript metadata and full transcript payload/text. |
| `speaker` | Speaker/participant identity from transcript or Recall metadata. |
| `speaker_turn` | Speaker-attributed utterance or grouped utterance span. |
| `extraction_run` | Extraction job status, model/provider, prompt version, input hashes, output status. |
| `analysis_entity` | Assumption, claim, decision, task, question, answer, risk, artifact, summary. |
| `evidence_span` | Transcript/speaker-turn span supporting analysis entities. |
| `analysis_edge` | Relationship between analysis entities and evidence or other entities. |
| `graph_sync_state` | Tracks Neo4j projection state for Postgres records. |
| `jobs` | Durable job queue for lifecycle, transcript, extraction, graph sync, retry, and purge work. |

## Neo4j Graph Projection

Neo4j should be treated as a rebuildable index, not the source of truth.

Initial Neo4j node labels:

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

Initial Neo4j relationship types:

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

Projection jobs should be idempotent. If Neo4j is unavailable, Postgres data remains canonical and graph projection can be retried or rebuilt later.

## Extraction Model

V1 extraction runs after the final transcript is available.

```text
final transcript
-> speaker turn builder
-> evidence span builder
-> extraction prompt/input chunks
-> structured extraction output
-> validation
-> storage
```

Extraction outputs must include provenance back to speaker turns or evidence spans. Inferred decisions and assumptions must carry confidence or status metadata where available.

## Internal UI Shape

V1 internal UI should include:

- Create/schedule bot form.
- Bot lifecycle status.
- Recording status.
- Transcript status.
- Meeting analysis list/detail page.
- Transcript and speaker-turn viewer.
- Speaker-turn summaries.
- Extracted assumptions, claims, evidence, decisions, tasks, questions, answers, risks, and artifacts.
- Delete/purge meeting action.

Auth is roadmap, but internal access protection is still required before using real data.

## Required Security Behavior

- Verify every Recall webhook before accepting or processing it.
- Use the raw request body for verification.
- Reject unverified requests before persistence or processing.
- Do not log raw transcript or speaker-turn text by default.
- Store secrets only in environment variables.
- Protect internal UI and bot-creation endpoints with the chosen V1 access gate.
- Provide meeting/recording deletion.

## Resolved Architecture Decisions

| ID | Decision | Resolution |
| --- | --- | --- |
| R1 | Storage stack | Self-hosted Postgres plus self-hosted Neo4j on the Linode VPS. |
| R2 | Graph model | Hybrid. Postgres is source of truth; Neo4j is a derived semantic graph projection. |
| R3 | Background jobs | Postgres job table plus separate worker process. |
| R4 | Internal access protection | Reverse-proxy basic auth for internal UI and bot creation. `/api/recall/webhooks` remains public and Recall-signature verified. |
| R5 | Consent/chat message | `Linus is recording and transcribing this meeting for internal use. The transcript and analysis may include speaker turns, decisions, tasks, assumptions, claims, and supporting evidence.` |
| R6 | Retention/deletion default | Keep data until manual deletion. V1 must support purge by meeting/recording. |

## VPS-Only Option Matrix: Storage And Graph

| Option | VPS Cost | Complexity | Fit | Notes |
| --- | --- | --- | --- | --- |
| Self-hosted Postgres with relational analysis tables | Low | Low-medium | Strong V1 fit | Best source-of-truth store for meetings, webhooks, transcripts, speaker turns, jobs, and analysis records. Graph-like behavior can use `analysis_entities` and `analysis_edges`. |
| Self-hosted Postgres plus pgvector | Low | Medium | Strong semantic recall fit | Keeps one primary database while adding vector search for later semantic recall. Requires installing/enabling pgvector on the VPS Postgres. |
| Self-hosted Postgres plus Neo4j | Medium-high | High | Strong graph fit | Postgres remains source of truth; Neo4j is a derived semantic graph. Adds service memory/disk/backups and sync complexity. |
| Self-hosted Postgres plus Kuzu | Low-medium | Medium | Medium-strong | Postgres remains source of truth; Kuzu can be a lightweight derived graph index on persistent disk. Better for internal/single-node workloads than distributed service workloads. |
| Self-hosted Neo4j only | Medium | Medium-high | Medium | Native graph from day one, but awkward as the only store for webhook events, transcript blobs, job state, and raw payloads. |
| Self-hosted Kuzu only | Low | Medium | Medium-low | Fewer moving pieces than Postgres plus graph DB, but risky as the sole durable service store for the full app. |

## VPS-Only Option Matrix: Background Jobs

| Option | VPS Cost | Complexity | Fit | Notes |
| --- | --- | --- | --- | --- |
| Postgres job table plus worker process | Low | Low-medium | Strong V1 fit | Fewest services if Postgres is selected. Good enough for bot lifecycle, transcript jobs, and extraction jobs at low volume. |
| Self-hosted Redis plus BullMQ worker | Low-medium | Medium | Stronger queue fit | Better retries, concurrency, delayed jobs, and queue visibility. Adds Redis as another VPS service. |
| Process-local worker loop | Low | Low | Medium | Very simple, but weaker durability if the process crashes unless paired with database-backed state. |
| Cron/systemd timers | Low | Low-medium | Medium | Good for scheduled cleanup/retries, not ideal as the primary queue for event-driven webhook work. |
| Separate worker container/process with shared DB | Low | Medium | Strong | Recommended shape regardless of queue backend; keeps webhook response fast and processing isolated. |

## VPS-Only Option Matrix: Internal Access Protection

| Option | VPS Cost | Complexity | Fit | Notes |
| --- | --- | --- | --- | --- |
| Reverse-proxy basic auth | Low | Low | Strong V1 fit | Nginx/Caddy can protect UI and bot-creation routes while leaving `/api/recall/webhooks` public for verified Recall requests. |
| App-level shared token gate | Low | Low | Medium-strong | Simple middleware/header/cookie gate, not full auth. Useful if route-level proxy rules are inconvenient. |
| Self-hosted WireGuard VPN | Low | Medium | Strong internal boundary | UI can be private over VPN, but Recall webhooks still need a public verified route. Requires VPN setup and client config. |
| Full auth now | Low-medium | Medium-high | Strong security | Conflicts with auth-as-roadmap unless risk requires it. Can run fully on the VPS. |
| Obscure URL only | Low | Low | Weak | Not acceptable for real meeting data. |

## Option Matrix: Consent Message

| Option | Cost | Complexity | Fit | Message Shape |
| --- | --- | --- | --- | --- |
| Privacy-forward default | Low | Low | Strong V1 fit | `Linus is recording and transcribing this meeting for internal use. The transcript and analysis may include speaker turns, decisions, tasks, assumptions, claims, and supporting evidence.` |
| Short default | Low | Low | Medium | `Linus is recording and transcribing this meeting.` |
| Per-meeting custom message | Low | Medium | Strong later | Internal user enters the message when creating the bot. Requires validation and defaults. |

## VPS-Only Option Matrix: Retention And Deletion

| Option | VPS Cost | Complexity | Fit | Notes |
| --- | --- | --- | --- | --- |
| Keep until manual deletion plus purge by meeting | Low | Low-medium | Strong V1 fit | Matches store-everything-first while still giving a deletion path. |
| Retention window enforced by worker/cron | Low | Medium | Strong privacy fit | Requires scheduled cleanup and clear documentation. |
| Environment-specific retention | Low | Medium | Medium-strong | Useful for dev/prod split, but adds config surface. |
| Keep forever with no purge | Low | Low | Weak | Not acceptable for real meeting data. |

## Architecture Acceptance Criteria

- V1 architecture supports Recall async transcription in `us-west-2`.
- V1 architecture uses a Linode VPS as the deployed backend.
- V1 architecture stores full meeting data and extraction outputs in self-hosted Postgres.
- V1 architecture projects semantic graph data into self-hosted Neo4j.
- Neo4j can be rebuilt from Postgres canonical records.
- V1 architecture verifies Recall webhooks before processing.
- V1 architecture separates webhook acknowledgment from long-running processing.
- V1 architecture uses a Postgres job table plus worker process for background work.
- V1 architecture protects internal routes with reverse-proxy basic auth while keeping Recall webhooks publicly reachable and verified.
- V1 architecture keeps realtime transcription out of V1 and documents it as roadmap.
- V1 architecture leaves the separate Fathom-to-Notion path independently operable.

## Next Action

Finalize implementation details around Postgres schema, Neo4j projection, worker execution, reverse-proxy basic auth, and purge behavior.
