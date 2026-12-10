#!/bin/sh
set -eu
image=${1:?Usage: scripts/test-container.sh IMAGE}
name="apexvoid-web-check-$$"
tmp=$(mktemp -d)
cleanup() { docker rm -f "$name" >/dev/null 2>&1 || true; rm -rf "$tmp"; }
trap cleanup EXIT HUP INT TERM
docker run -d --name "$name" --read-only --tmpfs /tmp --tmpfs /var/cache/nginx --tmpfs /var/run -p 127.0.0.1::8080 "$image" >/dev/null
port=$(docker port "$name" 8080/tcp | sed 's/.*://')
base="http://127.0.0.1:$port"
i=0
until curl -fsS "$base/" > "$tmp/body"; do i=$((i+1)); if [ "$i" -ge 30 ]; then docker logs "$name"; exit 1; fi; sleep 1; done
status() { expected=$1; path=$2; actual=$(curl -sS -o "$tmp/body" -w '%{http_code}' "$base$path"); [ "$actual" = "$expected" ] || { echo "$path: expected $expected, got $actual" >&2; exit 1; }; }
status 200 /vi/
for slug in fate trading ledger photobooth; do
  status 200 "/products/$slug/"
  status 200 "/vi/products/$slug/"
done
status 404 /missing/
grep -q 'Signal lost' "$tmp/body"
status 404 /vi/missing/
grep -q 'Mất tín hiệu' "$tmp/body"
headers=$(curl -sSI "$base/")
printf '%s\n' "$headers" | tr -d '\r' | grep -qi '^content-security-policy:'
printf '%s\n' "$headers" | tr -d '\r' | grep -qi '^permissions-policy:'
asset=$(curl -sS "$base/" | sed -n 's/.*href="\(\/_astro\/[^" ]*\.css\)".*/\1/p' | head -1)
[ -n "$asset" ]
headers=$(curl -sSI "$base$asset")
printf '%s\n' "$headers" | tr -d '\r' | grep -qi '^cache-control:.*immutable'
printf '%s\n' "$headers" | tr -d '\r' | grep -qi '^x-content-type-options: nosniff'
echo 'Container smoke checks passed.'
