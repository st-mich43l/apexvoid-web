#!/bin/sh
# Deploys two releases and rolls back, on this machine only, with the real
# ansible-library deploy_image role at the revision the release workflow pins,
# a throwaway registry and a private Docker network. Never touches production.
#
#   ANSIBLE_LIBRARY=../ansible-library scripts/rehearse-rollback.sh
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
library=${ANSIBLE_LIBRARY:-$root/../ansible-library}
ref=$(sed -n 's/.*ansible_ref=\([0-9a-f]\{40\}\).*/\1/p' "$root/.github/workflows/release.yml")
port=${REGISTRY_PORT:-5055}
registry="localhost:$port"
network=avw-rehearsal
tmp=$(mktemp -d)

# The compose template fixes the container name, so refuse to share it.
if docker inspect apexvoid-web >/dev/null 2>&1; then
  echo 'A container named apexvoid-web already exists here; not touching it.' >&2
  exit 1
fi
cleanup() {
  docker rm -f apexvoid-web "avw-registry-$$" >/dev/null 2>&1 || true
  docker network rm "$network" >/dev/null 2>&1 || true
  rm -rf "$tmp"
}
trap cleanup EXIT HUP INT TERM

mkdir "$tmp/library" "$tmp/next"
git -C "$library" archive "$ref" | tar -x -C "$tmp/library"
docker run -d --name "avw-registry-$$" -p "127.0.0.1:$port:5000" registry:2 >/dev/null
docker network create "$network" >/dev/null

# Release B is the working tree with a later patch version.
version_a=$(node -p "require('$root/package.json').version")
version_b=$(node -p "'$version_a'.replace(/\d+$/, (patch) => Number(patch) + 1)")
(cd "$root" && git ls-files -co --exclude-standard | tar -c -T -) | tar -x -C "$tmp/next"
sed -i "s/\"version\": \"$version_a\"/\"version\": \"$version_b\"/" "$tmp/next/package.json"
revision_a=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
revision_b=bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb

publish() { # directory version revision; prints the registry digest
  docker build -q --build-arg SITE_ENV=production \
    --build-arg SITE_URL=https://apexvoid.net --build-arg APP_VERSION="$2" \
    --build-arg REVISION="$3" -t "$registry/apexvoid-web:$3" "$1" >/dev/null
  docker push "$registry/apexvoid-web:$3" | sed -n 's/.*digest: \(sha256:[0-9a-f]*\).*/\1/p'
}
digest_a=$(publish "$root" "$version_a" "$revision_a")
digest_b=$(publish "$tmp/next" "$version_b" "$revision_b")
echo "Release A: $version_a $digest_a"
echo "Release B: $version_b $digest_b"

cat > "$tmp/deploy.yml" <<YAML
---
- hosts: localhost
  connection: local
  gather_facts: false
  vars_files: ["$tmp/library/inventory/group_vars/all/vars.yml"]
  tasks:
    - ansible.builtin.include_role:
        name: deploy_image
YAML
deploy() { # digest
  ANSIBLE_ROLES_PATH="$tmp/library/roles" ansible-playbook -i localhost, "$tmp/deploy.yml" \
    -e project=apexvoid-web -e src_base="$root" -e image_tag="$1" \
    -e deploy_root="$tmp/host" -e deploy_user="$(id -un)" \
    -e registry_namespace="$registry" -e routing_network="$network" >"$tmp/deploy.log" ||
    { cat "$tmp/deploy.log" >&2; exit 1; }
}
running() { # digest revision
  ansible-playbook -i localhost, "$root/deploy/verify-running.yml" -c local \
    -e stage_key=false -e target=localhost \
    -e expected_image="$registry/apexvoid-web@$1" -e expected_revision="$2" >"$tmp/verify.log"
}
served() { # version revision [attempts]
  address=$(docker inspect apexvoid-web --format "{{(index .NetworkSettings.Networks \"$network\").IPAddress}}")
  node "$root/scripts/verify-release.mjs" --local --url "http://$address:8080" \
    --site https://apexvoid.net --version "$1" --commit "$2" \
    --attempts "${3:-20}" --delay 500
}
release() { # name digest version revision
  deploy "$2"
  running "$2" "$4" || { cat "$tmp/verify.log" >&2; exit 1; }
  served "$3" "$4"
  echo "PASS: $1 deployed, healthy, digest and public identity verified"
}
rejected() { # description command...
  description=$1
  shift
  if "$@" >/dev/null 2>&1; then
    echo "FAIL: $description was accepted" >&2
    exit 1
  fi
  echo "PASS: $description is rejected"
}

release 'release A' "$digest_a" "$version_a" "$revision_a"
release 'release B' "$digest_b" "$version_b" "$revision_b"
rejected 'a stale version (expecting A while B is served)' served "$version_a" "$revision_a" 2
rejected 'a wrong image digest' running "$digest_a" "$revision_b"
release 'rollback to A' "$digest_a" "$version_a" "$revision_a"
echo 'Rollback rehearsal passed.'
