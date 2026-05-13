# Agent Plan: Recall Call Analysis

## Current Project Context

- The project is a standalone Next.js app named `recall-call-analysis`.
- The service sends Recall.ai bots to meetings, ingests post-meeting transcripts, stores canonical data in Postgres, and projects derived graph data into Neo4j.
- The service is separate from the Fathom-to-Notion integration, which remains independently operable in its own repository.
- Runtime configuration is environment-variable driven via `.env.example`.

## Collaboration Rule

All product and architecture decisions are user-owned. The agent may identify options, tradeoffs, risks, and unknowns, but must not choose deployment, data retention, authentication, ingestion, or graph behavior beyond explicit user direction.

## Spec Workflow

1. Requirements are captured in `features/graph-database.md`.
2. Architecture is captured in `architecture.md`.
3. Implementation details are captured in `implementation.md`.
4. Task sequencing specs live under `plan/[epic]/[story].md`.

## Current Status

- The feature has pivoted from a local-first graph recall layer to a Linode VPS-deployed Recall.ai call-analysis service.
- R1-R6 are resolved: Postgres plus Neo4j, Postgres job table plus worker, reverse-proxy basic auth, privacy-forward consent, and manual purge retention.
- V1 is internal-only, async post-meeting transcription, extraction after final transcript, store everything, manual purge.
- Roadmap items include app auth, realtime transcription, and live speaker-turn extraction.

## Next Action

Verify the standalone service with `npm run test`, `npm run lint`, and `npm run build`, then validate Recall.ai webhook/API details against live documentation before production deployment.
