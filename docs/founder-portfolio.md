# Founder portfolio

`/portfolio/` and `/vi/portfolio/` introduce the engineer behind ApexVoid. It is a page about the founder, not a product: it is not in the product registry. The full record stays on [mich43l.pro](https://mich43l.pro), which remains canonical for it.

## Source of truth

| What                                                                           | Where it is edited         |
| ------------------------------------------------------------------------------ | -------------------------- |
| Name, headline, introduction, figures, projects, capabilities, links, portrait | the `portfolio` repository |
| Section titles, button labels, page title and description                      | `src/i18n/index.ts`        |
| Products listed on the page                                                    | `src/data/products.ts`     |

The two sites share no runtime. Neither requests anything from the other, and each builds and deploys alone.

## Snapshot

`src/data/founder/` holds:

- `profile.snapshot.json`: the portfolio's `frontend/contract/public-profile.json`, byte for byte.
- `profile-schema.ts`: what this site accepts. Unknown fields, other versions, unapproved hosts, non-HTTPS addresses, email addresses and telephone numbers fail the build.
- `provenance.json`: source repository, commit, schema version, artifact path, SHA-256 of the snapshot and portrait, portrait owner and the date of the sync.

The portrait in `src/assets/founder/` is the portfolio's own photograph of its owner, copied at the same commit. Astro resizes it to AVIF and WebP at build time. It is not edited or regenerated.

## Updating the content

1. Change the content in `portfolio`, run its `pnpm export:public-profile`, and have that pull request reviewed.
2. Here, with the approved commit:

   ```sh
   pnpm sync:portfolio -- --ref <40-character commit>
   ```

   It reads that commit from GitHub, or from a local clone with `--from ../portfolio`. Branches and tags are refused.

3. Review the diff of the snapshot and provenance, run the checks in [testing](testing.md), update the screenshot baselines if the page changed, and open a pull request.

Builds never sync and need no network access to GitHub or mich43l.pro.

## Schema changes

A new or removed field is a new major version. Change the producer's schema, then `profile-schema.ts` and the components here, then sync. A snapshot this site does not know fails the build, so the live site is never affected by the portfolio alone.

## Release order

1. Merge the portfolio change with a merge commit, so the pinned commit stays reachable.
2. Merge and release this site.
3. Deploy the portfolio afterwards if it links to a route that this release adds.

## Rollback

Release the previous image as described in [operations](operations.md). To take back only content, revert the commit that changed the snapshot. Nothing on mich43l.pro has to change.

## Limitations

- Content changes on the portfolio appear here only after a sync, review and release.
- The figures are stated for the month in `metricsAsOf`; they do not advance with the clock.
- Project detail links depend on the portfolio keeping its `project-<id>` anchors.
