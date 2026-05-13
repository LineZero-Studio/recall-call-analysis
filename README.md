## Recall Call Analysis

Internal Recall.ai call-analysis service for a Linode VPS deployment.

- Recall region: `us-west-2`
- Bot name: `Linus`
- Canonical storage: self-hosted Postgres
- Graph projection: self-hosted Neo4j
- Jobs: Postgres job table plus worker process
- Internal access: reverse-proxy basic auth for `/recall` and bot-creation routes

## Development

Install dependencies and run the app:

```bash
npm install
npm run dev
```

Open [http://localhost:3000/recall](http://localhost:3000/recall) with your browser.

## Runtime

- Copy `.env.example` to `.env.local` and fill the Recall, Postgres, and Neo4j values.
- Run migrations with `npm run db:migrate`.
- Start the worker with `npm run recall:worker`.
- Configure Recall webhooks to `https://YOUR_DOMAIN/api/recall/webhooks`.

## Verification

```bash
npm run test
npm run lint
npm run build
```

Deployment setup details are in [`docs/recall-vps-setup.md`](docs/recall-vps-setup.md).

## Public Release Notes

- License: MIT. See [`LICENSE`](LICENSE).
- Do not commit real `.env*` files, Recall secrets, database URLs, transcripts, recordings, or logs.
- Keep production `/recall` and internal Recall API routes behind reverse-proxy basic auth.
- Keep `/api/recall/webhooks` public only for Recall delivery, with signature verification enabled.
