#!/usr/bin/env sh
set -eu

DOMAIN="${1:-}"
EMAIL="${2:-}"
ENV_FILE="${ENV_FILE:-deploy/env.production}"
SECRETS_FILE="${SECRETS_FILE:-/root/recall-call-analysis-secrets.txt}"

if [ -z "$DOMAIN" ]; then
  echo "Usage: sh deploy/create-production-env.sh <domain> [caddy-email]" >&2
  exit 2
fi

if [ -z "$EMAIL" ]; then
  EMAIL="admin@$DOMAIN"
fi

if [ -f "$ENV_FILE" ] && [ "${FORCE:-}" != "1" ]; then
  echo "$ENV_FILE already exists. Set FORCE=1 to regenerate it." >&2
  exit 0
fi

POSTGRES_PASSWORD="$(openssl rand -hex 24)"
NEO4J_PASSWORD="$(openssl rand -hex 24)"
BASIC_AUTH_PASSWORD="$(openssl rand -hex 18)"
BASIC_AUTH_HASH="$(docker run --rm caddy:2-alpine caddy hash-password --plaintext "$BASIC_AUTH_PASSWORD")"

mkdir -p "$(dirname "$ENV_FILE")"
cat > "$ENV_FILE" <<EOF
PUBLIC_DOMAIN=$DOMAIN
CADDY_EMAIL=$EMAIL
BASIC_AUTH_USER=recall
BASIC_AUTH_HASH=$BASIC_AUTH_HASH

RECALL_SERVICE_ENABLED=false
RECALL_INTERNAL_MODE=true
RECALL_REGION=us-west-2
RECALL_API_KEY=
RECALL_WORKSPACE_VERIFICATION_SECRET=
PUBLIC_API_BASE_URL=https://$DOMAIN
RECALL_BOT_NAME=Linus
RECALL_CONSENT_MESSAGE="Linus is recording and transcribing this meeting for internal use. The transcript and analysis may include speaker turns, decisions, tasks, assumptions, claims, and supporting evidence."
RECALL_LOG_RAW_PAYLOADS=false
ANALYSIS_GENERATION_ENABLED=true

POSTGRES_DB=recall_analysis
POSTGRES_USER=recall_user
POSTGRES_PASSWORD=$POSTGRES_PASSWORD
POSTGRES_URL=postgres://recall_user:$POSTGRES_PASSWORD@postgres:5432/recall_analysis

NEO4J_URI=bolt://neo4j:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=$NEO4J_PASSWORD

WORKER_ENABLED=true
JOB_POLL_INTERVAL_MS=1000
EOF
chmod 600 "$ENV_FILE"

cat > "$SECRETS_FILE" <<EOF
Recall Call Analysis generated local credentials

Basic auth URL: https://$DOMAIN/recall
Basic auth username: recall
Basic auth password: $BASIC_AUTH_PASSWORD

Postgres database: recall_analysis
Postgres username: recall_user
Postgres password: $POSTGRES_PASSWORD
Neo4j username: neo4j
Neo4j password: $NEO4J_PASSWORD

Add Recall API values directly in /opt/recall-call-analysis/deploy/env.production, then set RECALL_SERVICE_ENABLED=true.
EOF
chmod 600 "$SECRETS_FILE"

echo "Created $ENV_FILE and $SECRETS_FILE. Secrets were not printed."
