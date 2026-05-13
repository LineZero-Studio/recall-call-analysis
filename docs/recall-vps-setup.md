# Recall VPS Setup

## Scope

This service sends a Recall.ai bot named `Linus` to meetings, stores post-meeting transcripts and speaker turns in self-hosted Postgres, and projects extracted analysis into self-hosted Neo4j.

The Fathom-to-Notion integration remains in its separate repository.

## VPS Services

Run these on the Linode VPS:

- Node/Next.js app.
- Recall worker process: `npm run recall:worker`.
- Postgres.
- Neo4j.
- Reverse proxy with TLS and basic auth for internal routes.

Recall.ai remains external and must use the US West region: `us-west-2`.

## Required Env Vars

Use `.env.example` as the template. Required Recall values:

- `RECALL_SERVICE_ENABLED=true`
- `RECALL_REGION=us-west-2`
- `RECALL_API_KEY`
- `RECALL_WORKSPACE_VERIFICATION_SECRET`
- `PUBLIC_API_BASE_URL`
- `RECALL_BOT_NAME=Linus`
- `POSTGRES_URL`
- `NEO4J_URI`
- `NEO4J_USER`
- `NEO4J_PASSWORD`
- `WORKER_ENABLED=true` for the worker process

Do not commit real secrets.

## Reverse Proxy Boundary

Protect these paths with basic auth:

- `/recall`
- `/api/recall/bots`
- `/api/recall/meetings`

Leave this path public so Recall can deliver webhooks:

- `/api/recall/webhooks`

The webhook route verifies Recall signatures before persisting or enqueueing work.

## Setup Commands

The recommended VPS deployment is Docker Compose. Copy the public example env file and fill the real values directly on the VPS. Do not paste secrets into chat or commit them to git.

```bash
cp deploy/env.production.example deploy/env.production
```

Required production-only values in `deploy/env.production`:

- `PUBLIC_DOMAIN`
- `CADDY_EMAIL`
- `BASIC_AUTH_HASH`
- `RECALL_API_KEY`
- `RECALL_WORKSPACE_VERIFICATION_SECRET`
- `PUBLIC_API_BASE_URL`
- `POSTGRES_PASSWORD`
- `POSTGRES_URL`
- `NEO4J_PASSWORD`

Generate `BASIC_AUTH_HASH` on the VPS, not in chat:

```bash
docker run --rm caddy:2-alpine caddy hash-password
```

Or generate local Postgres, Neo4j, and basic-auth values on the VPS without printing secrets:

```bash
sh deploy/create-production-env.sh YOUR_DOMAIN admin@YOUR_DOMAIN
```

This leaves `RECALL_SERVICE_ENABLED=false` until you add Recall credentials directly in `deploy/env.production`.

Start the stack:

```bash
docker compose --env-file deploy/env.production -f deploy/docker-compose.yml up -d --build
```

Run migrations:

```bash
docker compose --env-file deploy/env.production -f deploy/docker-compose.yml run --rm app npm run db:migrate
```

Run a deployment health check without printing generated secrets:

```bash
sh deploy/vps-health-check.sh YOUR_DOMAIN
```

Local development remains available without Docker.

Install dependencies locally:

```bash
npm install
```

Initialize databases:

```bash
npm run db:migrate
```

Run the app:

```bash
npm run build
npm run start
```

Run the worker as a supervised process:

```bash
npm run recall:worker
```

## Recall Dashboard

Use the US West dashboard and configure a webhook endpoint:

```text
https://YOUR_DOMAIN/api/recall/webhooks
```

Subscribe to:

- `bot.*`
- `recording.done`
- `recording.failed`
- `transcript.done`
- `transcript.failed`

## Consent Message

Default:

```text
Linus is recording and transcribing this meeting for internal use. The transcript and analysis may include speaker turns, decisions, tasks, assumptions, claims, and supporting evidence.
```

## Retention

V1 keeps meeting data until manual deletion. Use the Recall UI purge control to queue deletion from Postgres and Neo4j.

## Roadmap

Realtime transcription and live speaker-turn extraction are intentionally not part of V1.
