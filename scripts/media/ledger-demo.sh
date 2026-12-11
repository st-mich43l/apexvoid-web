#!/bin/sh
# A throwaway Ledger for marketing captures: a clean copy of the product's
# source, an in-memory database and no bank or push credentials. It never reads
# a local .env or data directory and never talks to production.
#
#   LEDGER_REPO=../apexvoid-ledger scripts/media/ledger-demo.sh start|stop
set -eu
root=$(cd "$(dirname "$0")/../.." && pwd)
repo=${LEDGER_REPO:-$root/../apexvoid-ledger}
ref=${LEDGER_REF:-origin/master}
port=${LEDGER_PORT:-8093}
name=avw-ledger-demo

stop() {
  docker rm -f "$name-web" "$name-api" "$name-db" >/dev/null 2>&1 || true
  docker network rm "$name" >/dev/null 2>&1 || true
}

case ${1:-} in
  stop) stop ;;
  start)
    stop
    tmp=$(mktemp -d)
    trap 'rm -rf "$tmp"' EXIT
    git -C "$repo" archive "$ref" backend frontend | tar -x -C "$tmp"
    docker build -q -t "$name-api" "$tmp/backend" >/dev/null
    docker build -q -t "$name-web" "$tmp/frontend" >/dev/null
    docker network create "$name" >/dev/null
    docker run -d --rm --name "$name-db" --network "$name" \
      --tmpfs /var/lib/postgresql/data \
      -e POSTGRES_USER=demo -e POSTGRES_PASSWORD=demo -e POSTGRES_DB=demo \
      postgres:16-alpine >/dev/null
    until docker exec "$name-db" pg_isready -q -h 127.0.0.1 -U demo -d demo; do
      sleep 1
    done
    docker run -d --rm --name "$name-api" --network "$name" \
      --network-alias backend \
      -e DATABASE_URL="postgresql://demo:demo@$name-db:5432/demo" \
      -e SECRET_KEY="capture-only-$$" \
      -e SESSION_COOKIE_SECURE=false \
      -e MONTHLY_CLOSE_SCHEDULER_ENABLED=false \
      "$name-api" >/dev/null
    docker run -d --rm --name "$name-web" --network "$name" \
      -p "127.0.0.1:$port:80" "$name-web" >/dev/null
    until curl -fsS -o /dev/null -X POST "http://127.0.0.1:$port/api/auth/logout"; do
      sleep 1
    done
    echo "Demo Ledger on http://127.0.0.1:$port"
    git -C "$repo" rev-parse --short "$ref"
    ;;
  *)
    echo 'Usage: ledger-demo.sh start|stop' >&2
    exit 2
    ;;
esac
