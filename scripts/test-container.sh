#!/bin/sh
# Runs the production image and checks what only the real server can show.
#   scripts/test-container.sh IMAGE [REVISION]
set -eu
image=${1:?Usage: scripts/test-container.sh IMAGE [REVISION]}
root=$(cd "$(dirname "$0")/.." && pwd)
name="apexvoid-web-check-$$"
tmp=$(mktemp -d)
cleanup() { docker rm -f "$name" >/dev/null 2>&1 || true; rm -rf "$tmp"; }
trap cleanup EXIT HUP INT TERM
fail() { echo "FAIL: $1" >&2; docker logs "$name" >&2 || true; exit 1; }

docker run -d --name "$name" --read-only --tmpfs /tmp --tmpfs /var/cache/nginx --tmpfs /var/run -p 127.0.0.1::8080 "$image" >/dev/null
port=$(docker port "$name" 8080/tcp | sed 's/.*://')
base="http://127.0.0.1:$port"
i=0
until curl -fsS "$base/" >"$tmp/body"; do
  i=$((i + 1))
  [ "$i" -lt 30 ] || fail 'the container did not answer'
  sleep 1
done

[ "$(docker exec "$name" id -u)" != 0 ] || fail 'the server runs as root'
[ "$(docker inspect "$name" --format '{{json .Config.ExposedPorts}}')" = '{"8080/tcp":{}}' ] ||
  fail 'the image exposes something other than 8080'
docker exec "$name" test ! -e /usr/share/nginx/html/src || fail 'source files are served'
# The healthcheck itself, rather than waiting for its interval.
docker exec "$name" wget -q -O /dev/null http://127.0.0.1:8080/ || fail 'health check'

# Identity, routes, 404s, redirects, headers, cache rules, types and SEO files.
version=$(node -p "require('$root/package.json').version")
revision=${2:-$(docker inspect "$name" --format '{{index .Config.Labels "org.opencontainers.image.revision"}}')}
[ "$(docker inspect "$name" --format '{{index .Config.Labels "org.opencontainers.image.version"}}')" = "$version" ] ||
  fail "the image version label is not $version"
node "$root/scripts/verify-release.mjs" --local --url "$base" \
  --site https://apexvoid.net --version "$version" --commit "${revision:-unknown}" \
  --attempts 1 || fail 'release verification'

status() {
  actual=$(curl -sS -o "$tmp/body" -w '%{http_code}' "$base$2")
  [ "$actual" = "$1" ] || fail "$2: expected $1, got $actual"
}
for path in /.env /package.json /src/ /images/ /_astro/missing.js; do status 404 "$path"; done
headers=$(curl -sSI "$base/_astro/missing.js" | tr -d '\r')
if printf '%s\n' "$headers" | grep -qi '^cache-control:.*immutable'; then
  fail 'a missing asset is cached immutably'
fi
for path in /about /vi /products/fate; do
  location=$(curl -sSI "$base$path" | tr -d '\r' | sed -n 's/^[Ll]ocation: //p')
  [ "$location" = "$path/" ] || fail "$path redirects to $location"
done
echo 'Container checks passed.'
