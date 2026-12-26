# Architecture diagrams and their sources

The diagrams on `/architecture/` and on the product pages are drawn from the
typed data in `src/data/architecture/`. Nothing is fetched at run time: this
page records what was read, at which commit, and what was left out.

**Verified on 26 December 2026.** The commits are in
`src/data/architecture/sources.ts`, and each drawing links to them.

| Repository             | Commit         |
| ---------------------- | -------------- |
| `apexvoid-web`         | `270c765e8518` |
| `portfolio`            | `0c9bdf7b5414` |
| `apexvoid-trading-bot` | `c7828a6e28ba` |
| `apexvoid-trading`     | `6fb093389db9` |
| `apexvoid-ledger`      | `67ca22b7a695` |
| `apexvoid-occult`      | `c1f68b7ce4d7` |
| `apexvoid-photobooth`  | `821c160d72e6` |
| `ansible-library`      | `2105fb8162cc` |
| `action-library`       | `23b1dd232bc1` |
| `apexvoid-routing`     | `92a50afcfd98` |

## Left out of every diagram

The site is public, so no drawing carries network addresses, ports, host names,
firewall rules, bucket or distribution identifiers, account identifiers,
credentials or private endpoints. Unit and artifact tests check for addresses
and ports.

## The diagrams

### 01 Ecosystem context

- **Read:** `apexvoid-web` `src/data/products.ts`, `src/data/founder/`;
  `apexvoid-routing` `README.md`; `portfolio` `docs/public-profile.md`.
- **Limits:** shows which product links to which, not the traffic between them.
  The products share no backend, database, broker or sign-in, so none is drawn.

### 02 Infrastructure and hosting

- **Read:** `apexvoid-routing` `README.md`, `deployment-template/nginx/templates/`;
  `ansible-library` `inventory/group_vars/all/vars.yml`, `playbooks/deploy.yml`,
  `docs/photobooth-release-distribution.md`; `portfolio` `infra/main.tf`,
  `infra/README.md`; `apexvoid-web`
  `deployment-template/docker-compose.yml.j2`; `apexvoid-trading-bot`
  `docker-compose.yml`, `docs/security.md`.
- **Limits:** drawn from configuration, not from an inspection of the running
  hosts.
- **Omitted:** server size and location, container networks and volumes, backup
  arrangements.

### 03 Delivery pipeline

- **Read:** `apexvoid-web` `.github/workflows/ci.yml`, `release.yml`,
  `deploy/verify-running.yml`; `action-library`
  `.github/workflows/build-push-deploy.yml`; `ansible-library`
  `playbooks/deploy.yml`, `roles/deploy_image/`; `apexvoid-photobooth`
  `docs/RELEASING.md`, `.github/workflows/ci.yml`; `portfolio`
  `.github/workflows/ci.yml`, `infra/README.md`.
- **Limits:** the digest pin, image scan, post-release verification and
  ecosystem check are this website's. Other web products use the shared workflow
  without all of them, and the drawing keeps the two apart. The production gate
  records the release being replaced; it is not drawn as a human approval,
  because the workflow does not require one.

### 04 Trading Bot architecture

- **Read:** `apexvoid-trading-bot` `docs/architecture.md`,
  `docs/redis-contract.md`, `docs/transport/kafka.md`, `docs/execution.md`,
  `docker-compose.yml`. The composition follows the diagram on mich43l.pro.
- **Omitted:** strategy rules and thresholds, risk and position-size figures,
  positions, performance, manual order commands, third-party chart analysis.

### 05 Trading opportunity lifecycle

- **Read:** `apexvoid-trading-bot` `docs/analysis-engine.md`,
  `docs/architecture.md`, `docs/execution.md`, `docs/transport/kafka.md`,
  `docs/settlement.md`.
- **Limits:** one path through the lifecycle. Partial fills and target handling
  are part of execution and are not broken out.
- **Omitted:** the same as diagram 04.

### 06 Ledger architecture

- **Read:** `apexvoid-ledger` `docs/ARCHITECTURE.md`,
  `deployment-template/docker-compose.yml.j2`.
- **Omitted:** web push notifications, whose delivery is not verified.

### 07 Bank activity synchronisation

- **Read:** `apexvoid-ledger` `docs/ARCHITECTURE.md`,
  `backend/app/routers/sepay_webhook.py`, `backend/app/bank_activity.py`.
- **Omitted:** balances, bank and account details, webhook authentication
  material, any user's records.

### 08 Fate calculation and analysis

- **Read:** `apexvoid-occult` `docs/architecture/README.md`,
  `docs/architecture/ziwei-system.md`, `docs/privacy.md`, `README.md`,
  `deployment-template/docker-compose.yml.j2`.
- **Limits:** the running release can be behind the commit read; see Fate's own
  `/version.json`. The drawing describes method, not accuracy: none of it is
  offered as scientific prediction.
- **Omitted:** research candidates and experimental features, the yearly score
  panel and live facial analysis among them; the model version, which is
  deployment configuration.

### 09 Photobooth desktop architecture

- **Read:** `apexvoid-photobooth` `docs/ARCHITECTURE.md`, `docs/CAMERAS.md`,
  `docs/PHOTO_ENHANCEMENT.md`, `docs/PRINTING.md`, `docs/BOOTH_SECURITY.md`,
  `README.md`.
- **Limits:** Canon camera control and physical printing are implemented but
  have not been verified on hardware, and the page says so. Where
  `docs/ARCHITECTURE.md` and `docs/PRINTING.md` disagree about Windows print
  submission, the drawing follows `PRINTING.md` and the code.

### 10 Founder portfolio

- **Read:** `portfolio` `README.md`, `docs/architecture.md`,
  `docs/public-profile.md`, `docs/aws-deployment.md`, `infra/main.tf`,
  `infra/cloudfront-static-routes.js`, `.github/workflows/ci.yml`;
  `apexvoid-web` `docs/founder-portfolio.md`, `src/data/founder/`.
- **Limits:** hosting is drawn from the Terraform. On the verification date
  mich43l.pro reported the pinned commit and served `/vi/portfolio/`, which
  shows the page routing is live. Continuous integration checks the code; the
  uploaded release is a separate manual step.
- **Omitted:** bucket and distribution identifiers, account and state backend
  details, certificate and record values.

## Changing a diagram

1. Read the source repository first. Do not draw what it does not show.
2. Edit the diagram in `src/data/architecture/`: components, connections,
   numbered steps and both languages. A step needs a connection that carries it.
3. Place it in `src/data/architecture/layouts/`, once wide and once narrow. The
   unit tests refuse overlapping components, arrows through components, text
   that does not fit and boundaries that do not match their members.
4. Update the commit in `sources.ts`, the date, and this page.
5. Retake the screenshot baselines and look at them (see
   [testing](testing.md)).

A diagram or component tagged with a product follows that product's visibility
in `src/data/products.ts`: hidden products are removed from the drawings, the
text and the links.
