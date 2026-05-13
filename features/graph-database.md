# Feature Requirements: Recall Call Analysis And Semantic Recall

## Status

Revised Step 1 requirements spec after the Recall/Linode VPS service pivot. This supersedes the earlier local-first Kuzu-only and Vercel-based requirements.

## Product Goal

Build an internal V1 service that uses Recall.ai to send a bot named `Linus` to meetings, records the meeting, creates an async post-meeting transcript, stores the full meeting record, and extracts structured call analysis from the final transcript.

The first version prioritizes post-meeting call intelligence. Realtime transcription and live speaker-turn extraction are roadmap items.

## Settled Requirements

- Recall.ai region is `us-west-2`.
- The meeting bot name is `Linus`.
- The dev/service backend will deploy to a Linode VPS.
- Runtime infrastructure choices are constrained to services running on the VPS itself, except for Recall.ai as the external meeting provider.
- V1 is internal only.
- Full auth is a roadmap item, not a V1 requirement.
- V1 uses Recall async/post-meeting transcription.
- V1 extraction runs after the final transcript is available.
- V1 stores everything at first: bot lifecycle events, recording metadata, transcript, speaker turns, extraction outputs, and analysis artifacts.
- V1 uses self-hosted Postgres as the canonical source of truth.
- V1 uses self-hosted Neo4j as a derived semantic graph projection.
- V1 uses a Postgres job table plus worker process for background jobs.
- V1 protects internal UI and bot creation with reverse-proxy basic auth.
- Realtime transcription is a roadmap item.
- Live per-speaker-turn extraction is a roadmap item.
- Graph/storage decisions are resolved as self-hosted Postgres plus self-hosted Neo4j on the VPS.
- The separate Fathom-to-Notion integration must remain independently operable unless explicitly changed later.

## Superseded Requirements

The earlier local-first graph requirement is superseded for this Recall service pivot:

- Hosted graph/recall infrastructure was previously forbidden from seeing raw meeting data.
- That rule no longer applies to this VPS-deployed Recall service because the service intentionally receives and stores Recall meeting data.
- The replacement rule is stricter deployed-service governance: verify inbound Recall requests, minimize logs, protect internal routes, define deletion behavior, and avoid accidental public exposure.

## V1 Flow

```text
Internal user submits meeting URL
-> VPS backend creates Recall bot named Linus
-> Linus joins and records the meeting
-> Recall sends verified bot/recording webhooks
-> recording.done triggers async transcript creation
-> transcript.done triggers transcript retrieval and processing
-> backend stores full meeting data
-> backend creates speaker turns
-> backend extracts summaries, assumptions, evidence, decisions, tasks, artifacts, and related analysis
-> internal UI shows post-meeting analysis
```

## Roadmap Flow

```text
Create bot with realtime transcript endpoint
-> Recall sends transcript.data events during the call
-> backend stores speaker turns incrementally
-> live extraction processes turns or rolling windows
-> internal UI shows live speaker-turn summaries and extracted intelligence
```

## V1 Analysis Outputs

V1 should support these outputs after the final transcript is available:

- Speaker turns.
- Speaker-turn summaries.
- Meeting-level summary.
- Assumptions.
- Claims.
- Evidence references.
- Decisions.
- Tasks/action items.
- Questions.
- Answers.
- Risks/open issues.
- Artifacts/links mentioned or produced.

## Ontology Direction

The revised ontology is call-analysis first. Postgres is the canonical store and Neo4j is the derived semantic graph projection for graph/semantic recall.

| Entity | Definition |
| --- | --- |
| `meeting` | The call/session being analyzed. |
| `bot` | Recall bot instance, named `Linus` for V1-created bots. |
| `recording` | Recall recording resource. |
| `transcript` | Final async transcript resource and source text. |
| `speaker` | Participant/speaker identity from Recall transcript data. |
| `speaker_turn` | Atomic speaker-attributed utterance or grouped utterance span. |
| `turn_summary` | Summary of one speaker turn or a turn window. |
| `assumption` | Something treated as true without direct proof. |
| `claim` | A stated assertion. |
| `evidence` | Source span supporting a claim, assumption, decision, or task. |
| `decision` | Explicit or inferred commitment/choice. |
| `task` | Follow-up work/action item. |
| `question` | Ask, uncertainty, or open issue. |
| `answer` | Response to a question. |
| `risk` | Potential issue, blocker, or concern. |
| `artifact` | URL, document, repo, file, Notion page, or other durable object referenced by the call. |

## Trust And Access Requirements

- V1 is internal only even though the VPS exposes public HTTPS routes for Recall webhooks and selected app routes.
- Full auth is roadmap, but V1 still needs temporary internal access control implemented on the VPS before storing real meeting data.
- Recall webhooks and callbacks must be verified before processing.
- Webhook handlers must acknowledge valid requests quickly and move long-running work to asynchronous processing where feasible.
- Raw transcripts and speaker turns must not be logged by default.
- Secrets must live in VPS environment files, process manager secrets, or local `.env` files, never in source control.
- The service must support deleting stored data for a meeting/recording.

## Recall Requirements

- Use the US West Recall API and dashboard: `us-west-2`.
- Use region-matched `RECALL_API_KEY`.
- Use region-matched `RECALL_WORKSPACE_VERIFICATION_SECRET`.
- Configure dashboard webhooks in the US West Recall dashboard.
- Subscribe to bot lifecycle, recording completion/failure, and transcript completion/failure events.
- Bot creation should include a visible bot name of `Linus`.
- Bot creation should include an appropriate consent/notice chat message when supported by the meeting platform.

## Non-Goals For V1

- Realtime transcript processing.
- Live speaker-turn extraction.
- Full production auth.
- Multi-tenant public SaaS behavior.
- Building a custom meeting bot instead of using Recall.ai.
- Replacing the separate Fathom-to-Notion integration.
- Replacing Postgres as the canonical store or Neo4j as the V1 graph projection.

## Resolved Decisions For Revised Architecture

| ID | Decision | Resolution |
| --- | --- | --- |
| R1 | V1 storage stack | Self-hosted Postgres plus self-hosted Neo4j on the Linode VPS. |
| R2 | V1 graph model | Hybrid: Postgres is canonical source of truth; Neo4j is a derived semantic graph projection. |
| R3 | Background jobs | Postgres job table plus worker process. |
| R4 | Internal access protection before full auth | Reverse-proxy basic auth for internal UI and bot creation; Recall webhook route remains public and signature-verified. |
| R5 | Consent message | `Linus is recording and transcribing this meeting for internal use. The transcript and analysis may include speaker turns, decisions, tasks, assumptions, claims, and supporting evidence.` |
| R6 | Transcript retention policy | Keep until manual deletion plus purge by meeting/recording. |

## Acceptance Criteria For V1

- Internal user can create/schedule a Recall bot named `Linus` for a meeting URL.
- Recall webhooks are verified before processing.
- The service tracks bot, recording, and transcript lifecycle state.
- Async transcript creation starts after recording completion.
- Final transcript is stored.
- Speaker turns are derived and stored.
- Post-meeting extraction produces the V1 analysis outputs.
- Analysis UI can display meeting, transcript, turns, summaries, assumptions, evidence, decisions, and tasks.
- Real meeting data is not logged by default.
- Data for a meeting/recording can be deleted.
- Separate Fathom-to-Notion behavior remains independently operable.
