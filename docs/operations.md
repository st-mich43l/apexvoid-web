# Releasing, verifying and rolling back

A push to `master` releases to https://apexvoid.net through
`.github/workflows/release.yml`.

## Version and release identity

`package.json` is the only version authority. The release workflow reads it for
the image label, the container build refuses an `APP_VERSION` that disagrees
with it, and the built site publishes it at `/version.json`:

```json
{
  "name": "apexvoid-web",
  "version": "1.11.0",
  "commit": "<git sha>",
  "builtAt": "<UTC time>"
}
```

Those four public fields are all it ever contains. `commit` is `unknown` and
`builtAt` is `null` in builds that are not handed them. It is served with
`Cache-Control: no-store`. The image digest is not in it: an image cannot know
its own, so the digest is checked on the host.

## Pipeline

| Job           | What it does                                                          | Blocks the release |
| ------------- | --------------------------------------------------------------------- | ------------------ |
| `credentials` | Both deployment secrets exist                                         | yes                |
| `validate`    | The whole of `ci.yml`                                                 | yes                |
| `approval`    | `production` environment; records product health and the live release | yes                |
| `release`     | Build, scan, publish and deploy by digest (`action-library`)          | yes                |
| `verify`      | The new release is what is being served and running                   | yes                |
| `ecosystem`   | Compares the other products' health with the record                   | new failures only  |

`verify` fails unless:

- `scripts/verify-release.mjs` finds this version and commit at
  `/version.json`, retrying for two minutes, and then checks the routes, the
  two 404 pages, the slash redirect, HTTP to HTTPS, security and cache headers,
  asset types and compression, canonical URL, robots and sitemap;
- `deploy/verify-running.yml` finds a healthy `apexvoid-web` container running
  `mich43l/apexvoid-web@<digest>`, where the digest is the registry's for this
  commit's tag, with a matching revision label.

The `ecosystem` job reports each product as `healthy`, `already unhealthy`,
`newly unhealthy`, `recovered` or `indeterminate` (no answer at all, or no
record to compare with). Only `newly unhealthy` fails the job. It runs even
when the deployment failed. A failure there does not undo the release: check
whether the website or the shared router caused it.

The pins: `action-library` in the `release` job, and `ansible-library` once, in
the `approval` job's `release` step. No change to either repository is needed.

## Rollback

Roll back when the live site is broken or `verify` fails after the container was
replaced, and the owner has approved it. There is no automatic rollback.

You need the Ansible Vault password. The values to return to are in the failed
run's summary under "Previous release" and in its `release-record` artifact
(kept 90 days): image digest, version and website commit. The summary also names
the Ansible revision. The routing revision is that of `apexvoid-routing` at the
time; a website rollback does not change it.

From an `ansible-library` checkout at the recorded revision, with `$WEB` an
`apexvoid-web` checkout at the recorded commit:

```sh
ansible-playbook playbooks/deploy.yml -e project=apexvoid-web \
  -e src_base="$WEB" -e image_tag=sha256:<previous digest> --ask-vault-pass
ansible-playbook "$WEB/deploy/verify-running.yml" --ask-vault-pass \
  -e expected_image=mich43l/apexvoid-web@sha256:<previous digest>
node scripts/verify-release.mjs --url https://apexvoid.net \
  --version <previous version> --commit <previous commit>
node scripts/ecosystem-health.mjs compare ecosystem.json
```

The `deploy/` playbook and the two scripts exist from 1.11.0, so run them from a
current checkout. `verify-release.mjs` also needs `/version.json` and the 1.11.0
headers: after rolling back to 1.10.0 or earlier, rely on the digest check and
open the routes by hand. Those releases redirect `/products` and the other
slash-less paths to an unreachable `:8080` address.

If the rollback itself fails, the deploy role prints the container status and
logs. Fix the cause and rerun the same command; it is safe to repeat. Do not
remove volumes, restart unrelated services or change DNS or mail records. A 502
on the apex means the router cannot reach a healthy `apexvoid-web` on the
`routing` network.

## Rehearsal

```sh
ANSIBLE_LIBRARY=../ansible-library scripts/rehearse-rollback.sh
```

On this machine only: it deploys two releases with the real `deploy_image` role
at the pinned revision, using a throwaway registry and a private network, checks
that a stale version and a wrong digest are rejected, then rolls back. It needs
Docker, Ansible and an `ansible-library` checkout, and refuses to run if a
container named `apexvoid-web` already exists. It does not exercise SSH, the
vault or the router.
