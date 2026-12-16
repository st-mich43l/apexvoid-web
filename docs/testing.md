# Testing

```sh
pnpm install --frozen-lockfile
pnpm format:check && pnpm lint && pnpm check && pnpm test
pnpm test:privacy      # hidden products and drafts never reach the output
pnpm test:preview      # a non-production build is not indexable
SITE_ENV=production SITE_URL=https://apexvoid.net pnpm build
pnpm test:artifacts    # SEO files and release metadata of that build
pnpm test:budgets      # download sizes of the homepage, images included
pnpm exec playwright install chromium
pnpm test:e2e          # the Chromium regression suite
```

With Docker, after a production build:

```sh
PROJECTS='compat-chromium compat-firefox compat-webkit' scripts/visual.sh
pnpm test:visual       # screenshot comparison
docker build --build-arg SITE_ENV=production --build-arg SITE_URL=https://apexvoid.net \
  --build-arg APP_VERSION="$(node -p 'require("./package.json").version')" -t apexvoid-web:check .
scripts/test-container.sh apexvoid-web:check
docker run -d --rm --name web -p 127.0.0.1:8080:8080 apexvoid-web:check
BASE_URL=http://127.0.0.1:8080 PROJECTS=container scripts/visual.sh
docker stop web
```

## Architecture diagrams

`tests/unit/architecture.test.ts` checks the registry (identities, references,
numbered steps, both languages, sources, visibility, nothing that looks like an
address) and the geometry of both layouts of every diagram.
`tests/e2e/architecture.spec.ts` checks fit at eight widths, navigation, themes,
keyboard use, the expanded view and the page without JavaScript. The visual
suite holds one image of each diagram.

## Visual baselines

`tests/e2e/__screenshots__/` holds layout screenshots in both themes and
languages. Fonts and rasterization differ between machines, so they are only
compared inside the Playwright image that CI uses (`scripts/visual.sh`).
Canvases are hidden in them; what the GPU draws is checked by geometry, pixel
coverage and reproducibility in `singularity.spec.ts`. Whole sections below the fold
are compared as element screenshots with the sticky header hidden.

After an intended layout change, run `scripts/visual.sh --update-snapshots`,
look at every changed image, and commit them with the change. CI never writes a
baseline. When `@playwright/test` is upgraded, change the image tag in `ci.yml`
too and review the baselines again.

## Not covered by automation

- A physical iPhone or Android phone. Playwright's WebKit is not iOS Safari.
- Real GPUs other than the ones listed in [performance](performance.md).
- Screen reader output. axe finds only part of what WCAG 2.2 AA requires.
- The deploy playbook over SSH against the real host.
