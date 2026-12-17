# Maintenance guide

This guide keeps the public site small and independently deployable. It does not
authorize a release, a DNS change or an infrastructure change.

## Source of truth

| Area                           | Authority                                                            | Consumer rule                                                                                                         |
| ------------------------------ | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Product facts and public links | Each product repository; summarized in `src/data/products.ts`        | Verify every claim and access restriction before editing the typed registry.                                          |
| Product imagery                | Published, privacy-safe exports described in `docs/product-media.md` | Keep provenance, bilingual alt text and captions with each media item.                                                |
| Founder profile                | `portfolio` public-profile contract                                  | Sync only an approved immutable commit with `pnpm sync:portfolio`.                                                    |
| Architecture diagrams          | Current source revisions in `src/data/architecture/sources.ts`       | Read the cited source files, update both code and `docs/architecture-sources.md`, and exclude private infrastructure. |
| Brand geometry                 | `src/lib/brand/mark.ts`                                              | Preserve this geometry until an independently verifiable canonical AVDS release is available.                         |
| AVDS tokens                    | Intended source: `st-mich43l/apexvoid-design-system`                 | Do not claim canonical adoption until repository access, release, source commit and checksums are verified.           |
| Deployment and rollback        | `docs/operations.md` and the production workflow                     | Deploy scanned images by digest; rollback only with owner authorization.                                              |

## AVDS snapshot update

The website builds offline from the checked-in snapshot. It must never fetch CSS
or tokens during a normal build or deployment.

Before synchronization, independently confirm the canonical repository and the
approved artifact release. Record its immutable commit and manifest checksum.
Then run from the repository root:

```sh
pnpm sync:design-system -- --check \
  --from ../apexvoid-design-system \
  --version 0.1.0 \
  --commit <approved-commit> \
  --manifest-sha256 <approved-manifest-sha256>
```

After reviewing the verification output, use `--sync` instead of `--check` to
copy the exact files. The script accepts a repository directory, not an archive;
it rejects symlinked paths, unlisted files, unexpected artifacts, version
mismatches and checksum mismatches. It does not prove repository ownership or
release authenticity. Review the generated diff and run all normal checks
before opening a PR. Ordinary CI never synchronizes AVDS.

## Routine maintenance

- Monthly, review dependency and container security reports, release health,
  public product links, and the performance budget report.
- On a product release, verify only facts and routes that changed; update the
  registry and provenance documentation together.
- On a portfolio profile change, review the producer PR first, then sync its
  approved commit and review the snapshot diff.
- On an architecture change, read source documentation, update source SHAs,
  verify wide and narrow diagram layouts, and check that no private endpoints or
  identifiers entered the public data.
- On a brand or token release, follow the AVDS pinning procedure above and
  compare computed styles in both themes before merging.

## Incident response

For a failed release, use the workflow summary and its retained release record
to identify the previous digest, website commit and Ansible revision. Follow
the owner-authorized steps in `docs/operations.md`. The workflow does not
automatically roll back. Do not change DNS, email, unrelated services or shared
routing during a website rollback.

## Release and rollback readiness

`package.json` is the version authority. A pull request does not deploy.
Production deployment runs only on `master` or by an authorized manual dispatch;
the pipeline gates on quality, container, browser, digest and release identity
checks. Verify `/version.json` and the running image digest after deployment.

The current release remains **not ready for maintenance mode** until the AVDS
repository/release provenance blocker is resolved or the owner explicitly
accepts a reduced AVW-3 scope. The original route `/design-system/` remains
unpublished while that source is unverified.

## Backlog

- **P0:** Verify the canonical AVDS repository and v0.1.0 release; reconcile the
  local initialization against its source and publish a bilingual reference
  only after that evidence is available.
- **P1:** Repeat Lighthouse and WebGL frame-rate measurements on a physical
  mobile device; `docs/performance.md` records the known laboratory limitation.
- **P2:** Continue reviewing product facts and screenshots when the upstream
  products change. No product runtime or deployment coupling is intended.
