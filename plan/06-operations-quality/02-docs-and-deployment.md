# Story: Docs And Deployment

## Sequence

Epic 06, Story 02. Final V1 readiness story.

## Objective

Document Linode VPS deployment, Recall US West setup, internal access, webhook configuration, and V1/roadmap boundaries.

## Prerequisites

- `plan/06-operations-quality/01-tests-and-privacy-review.md` complete.

## Scope

- Document required Recall region: `us-west-2`.
- Document Recall API key and workspace verification secret setup.
- Document VPS environment variables, service/process management, reverse proxy, TLS, firewall, and backup expectations.
- Document Recall dashboard webhook setup.
- Document bot name and consent message.
- Document V1 async transcript flow.
- Document roadmap realtime flow as not implemented.
- Document data retention/deletion behavior.
- Document that the Fathom/Notion integration remains in a separate repo.

## Out Of Scope

- Public marketing docs.
- Full auth docs before auth exists.

## Acceptance Criteria

- A technical user can configure Recall and the Linode VPS from the docs.
- Docs clearly identify internal-only V1 boundaries.
- Docs clearly identify auth and realtime transcription as roadmap items.
- Docs explain how to purge meeting data.

## Verification

- Follow docs from a clean environment checklist.
- Run final lint/test/build.

## Handoff

After this story, V1 can be used internally with the selected storage/job/access decisions.
