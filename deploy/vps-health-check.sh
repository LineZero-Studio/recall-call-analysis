#!/usr/bin/env sh
set -eu

DOMAIN="${1:-}"
SECRETS_FILE="${SECRETS_FILE:-/root/recall-call-analysis-secrets.txt}"

if [ -z "$DOMAIN" ]; then
  echo "Usage: sh deploy/vps-health-check.sh <domain>" >&2
  exit 2
fi

compose() {
  docker compose --env-file deploy/env.production -f deploy/docker-compose.yml "$@"
}

compose ps

compose exec -T app node -e 'fetch("http://localhost:3000/api/recall/health").then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))'
echo "app-health-ok"

unauth_code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 30 "https://$DOMAIN/api/recall/health")"
if [ "$unauth_code" != "401" ]; then
  echo "expected unauthenticated internal health to return 401, got $unauth_code" >&2
  exit 1
fi
echo "internal-auth-boundary-ok"

auth_password="$(grep '^Basic auth password:' "$SECRETS_FILE" | cut -c22-)"
ui_code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 30 -u "recall:$auth_password" "https://$DOMAIN/recall")"
if [ "$ui_code" != "200" ]; then
  echo "expected authenticated UI to return 200, got $ui_code" >&2
  exit 1
fi
echo "authenticated-ui-ok"

webhook_code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 30 -X POST -H 'content-type: application/json' --data '{}' "https://$DOMAIN/api/recall/webhooks")"
if [ "$webhook_code" != "401" ]; then
  echo "expected unsigned webhook POST to return 401, got $webhook_code" >&2
  exit 1
fi
echo "webhook-signature-boundary-ok"
