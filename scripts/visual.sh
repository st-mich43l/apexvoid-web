#!/bin/sh
# Runs Playwright inside the image CI uses, where screenshot baselines are
# comparable. Build the site first. Review every image before committing an
# update; CI never writes one.
#
#   scripts/visual.sh                       compare
#   scripts/visual.sh --update-snapshots    rewrite the baselines
#   PROJECTS='compat-firefox' scripts/visual.sh
set -eu
cd "$(dirname "$0")/.."
version=$(node -p "require('./node_modules/@playwright/test/package.json').version")
args=''
for project in ${PROJECTS:-visual}; do args="$args --project=$project"; done
# A server on this machine is only reachable through the host network.
network=''
[ -z "${BASE_URL:-}" ] || network='--network host -e BASE_URL'
# shellcheck disable=SC2086
exec docker run --rm --ipc=host $network --user "$(id -u):$(id -g)" -e HOME=/tmp \
  -v "$PWD:$PWD" -w "$PWD" "mcr.microsoft.com/playwright:v$version-noble" \
  node_modules/.bin/playwright test $args "$@"
