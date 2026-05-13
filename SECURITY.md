# Security Policy

This service can process sensitive meeting transcripts and call analysis data.

## Public Repository Safety

- Do not commit real `.env*` files, API keys, webhook secrets, database URLs, transcript exports, recording files, or logs.
- Keep `.env.example` as placeholders only.
- Use synthetic fixtures in tests.
- Do not log raw transcripts or speaker-turn text by default.

## Deployment Boundary

- Protect `/recall`, `/api/recall/bots`, and `/api/recall/meetings` with reverse-proxy basic auth or stronger access control.
- Keep `/api/recall/webhooks` reachable by Recall.ai and rely on signature verification before persistence or job enqueueing.
- Store production secrets in VPS environment files or the process supervisor, not in source control.

## Reporting

For private deployments, report security issues through the deployment owner's private support channel rather than opening issues that include secrets or meeting data.
